import type common from "@ohos:app.ability.common";
import type Want from "@ohos:app.ability.Want";
import type { BusinessError } from "@ohos:base";
import deviceInfo from "@ohos:deviceInfo";
import productViewManager from "@hms:core.appgalleryservice.productViewManager";
import image from "@ohos:multimedia.image";
import fs from "@ohos:file.fs";
import preferences from "@ohos:data.preferences";
import type { ToolItem } from '../model/ToolData';
/**
 * 已添加到桌面的快捷方式记录。
 * 系统查询接口在 6.1.1(24) 及以上可用，低版本回退到本地缓存。
 */
export interface PinnedShortcut {
    shortcutId: string;
    toolId: string;
    label: string;
    url: string;
}
/** 快捷方式操作结果，message 直接用于 toast 提示 */
export interface ShortcutResult {
    ok: boolean;
    code: number;
    message: string;
}
const PARAM_TOOL_ID: string = 'shortcut_tool_id';
const PARAM_TOOL_URL: string = 'shortcut_url';
const PARAM_TOOL_TITLE: string = 'shortcut_title';
/**
 * 桌面快捷方式管理：基于 AppGallery Kit 的「应用内快捷方式」能力。
 *
 * 说明：
 * 1. 使用「自定义资源方式」校验并加桌（label 文本 + 沙箱 PNG 图标），
 *    因此自带应用和用户自行添加的应用都可以加桌。
 * 2. 系统限制单个应用最多 2 个快捷方式。
 * 3. 图标必须是沙箱内的 PNG/WebP 文件，且不超过 100KB。
 */
export class DesktopShortcutManager {
    static readonly MAX_COUNT: number = 2;
    static readonly BUNDLE_NAME: string = 'com.aitransformer.bowenapp';
    static readonly MODULE_NAME: string = 'entry';
    static readonly ABILITY_NAME: string = 'EntryAbility';
    private static readonly PREF_NAME: string = 'toolData';
    private static readonly PINNED_KEY: string = 'pinnedShortcuts';
    private static readonly ICON_DIR_NAME: string = 'shortcut_icons';
    private static readonly ICON_MAX_BYTES: number = 100 * 1024;
    private static readonly ICON_START_SIZE: number = 192;
    private static readonly ICON_MIN_SIZE: number = 72;
    /** 当前系统是否支持查询桌面快捷方式（6.1.1 / API 24 起） */
    static supportsQuery(): boolean {
        return deviceInfo.sdkApiVersion >= 24;
    }
    /** 当前系统是否支持在应用内删除桌面快捷方式（6.1.1 / API 24 起） */
    static supportsRemove(): boolean {
        return deviceInfo.sdkApiVersion >= 24;
    }
    /**
     * 查询已加桌的快捷方式。
     * 优先使用系统接口，失败（低版本、模拟器、服务异常）时回退到本地缓存。
     */
    static async queryPinned(ctx: common.UIAbilityContext): Promise<PinnedShortcut[]> {
        if (!DesktopShortcutManager.supportsQuery()) {
            return DesktopShortcutManager.readCache(ctx);
        }
        try {
            const infos: productViewManager.PinShortcutInfo[] = await productViewManager.getPinShortcutInfos();
            const list: PinnedShortcut[] = [];
            for (let i = 0; i < infos.length; i++) {
                const info: productViewManager.PinShortcutInfo = infos[i];
                let toolId: string = '';
                let url: string = '';
                const params: Record<string, Object> | undefined = info.want?.parameters;
                if (params) {
                    const rawId: Object | undefined = params[PARAM_TOOL_ID];
                    if (rawId !== undefined) {
                        toolId = String(rawId);
                    }
                    const rawUrl: Object | undefined = params[PARAM_TOOL_URL];
                    if (rawUrl !== undefined) {
                        url = String(rawUrl);
                    }
                }
                if (toolId === '') {
                    // 不是本应用通过本功能创建的快捷方式
                    continue;
                }
                list.push({
                    shortcutId: info.shortcutId,
                    toolId: toolId,
                    label: info.label !== undefined ? info.label : '',
                    url: url
                });
            }
            DesktopShortcutManager.writeCache(ctx, list);
            return list;
        }
        catch (e) {
            console.error('getPinShortcutInfos error', JSON.stringify(e));
            return DesktopShortcutManager.readCache(ctx);
        }
    }
    /** 将某个应用添加到桌面快捷方式 */
    static async add(ctx: common.UIAbilityContext, tool: ToolItem): Promise<ShortcutResult> {
        const pinned: PinnedShortcut[] = await DesktopShortcutManager.queryPinned(ctx);
        for (let i = 0; i < pinned.length; i++) {
            if (pinned[i].toolId === tool.id) {
                return { ok: false, code: 1006620003, message: '该应用已经添加过桌面快捷方式' };
            }
        }
        if (pinned.length >= DesktopShortcutManager.MAX_COUNT) {
            return {
                ok: false,
                code: 1006620004,
                message: '最多只能添加 ' + DesktopShortcutManager.MAX_COUNT + ' 个桌面快捷方式'
            };
        }
        let iconPath: string = '';
        try {
            iconPath = await DesktopShortcutManager.prepareIcon(ctx, tool);
        }
        catch (e) {
            console.error('prepareIcon error', JSON.stringify(e));
            return { ok: false, code: -1, message: '快捷方式图标生成失败，请重试' };
        }
        const shortcutId: string = 'ai_tool_' + Date.now().toString();
        const want: Want = DesktopShortcutManager.buildWant(tool);
        try {
            // 1. 校验是否允许加桌，拿到一次性 tid
            const check: productViewManager.CheckShortcutResult = await productViewManager.checkPinShortcutPermitted(ctx, shortcutId, want, tool.name, iconPath, '');
            const tid: string = check.tid !== undefined ? check.tid : '';
            if (tid === '') {
                return { ok: false, code: -2, message: '快捷方式校验失败，请稍后重试' };
            }
            // 2. 弹出系统确认框并加桌
            await productViewManager.requestNewPinShortcut(ctx, tid);
            const updated: PinnedShortcut[] = [];
            for (let i = 0; i < pinned.length; i++) {
                updated.push(pinned[i]);
            }
            updated.push({
                shortcutId: shortcutId,
                toolId: tool.id,
                label: tool.name,
                url: tool.url
            });
            DesktopShortcutManager.writeCache(ctx, updated);
            return { ok: true, code: 0, message: '已添加到桌面' };
        }
        catch (e) {
            const error: BusinessError = e as BusinessError;
            console.error('add shortcut error', JSON.stringify(error));
            return {
                ok: false,
                code: error.code,
                message: DesktopShortcutManager.describeAddError(error.code)
            };
        }
    }
    /** 移除某个已加桌的快捷方式（系统会弹出删除确认框） */
    static async remove(ctx: common.UIAbilityContext, shortcutId: string): Promise<ShortcutResult> {
        if (!DesktopShortcutManager.supportsRemove()) {
            return {
                ok: false,
                code: 801,
                message: '当前系统版本不支持应用内移除，请在桌面长按图标删除'
            };
        }
        try {
            await productViewManager.removePinShortcut(ctx, shortcutId);
            const pinned: PinnedShortcut[] = await DesktopShortcutManager.queryPinned(ctx);
            const left: PinnedShortcut[] = [];
            for (let i = 0; i < pinned.length; i++) {
                if (pinned[i].shortcutId !== shortcutId) {
                    left.push(pinned[i]);
                }
            }
            DesktopShortcutManager.writeCache(ctx, left);
            return { ok: true, code: 0, message: '已移除桌面快捷方式' };
        }
        catch (e) {
            const error: BusinessError = e as BusinessError;
            console.error('remove shortcut error', JSON.stringify(error));
            if (error.code === 1006620010) {
                // 快捷方式已不存在，视为移除成功
                const pinned: PinnedShortcut[] = await DesktopShortcutManager.queryPinned(ctx);
                const left: PinnedShortcut[] = [];
                for (let i = 0; i < pinned.length; i++) {
                    if (pinned[i].shortcutId !== shortcutId) {
                        left.push(pinned[i]);
                    }
                }
                DesktopShortcutManager.writeCache(ctx, left);
                return { ok: true, code: 0, message: '该快捷方式已不在桌面' };
            }
            return { ok: false, code: error.code, message: DesktopShortcutManager.describeRemoveError(error.code) };
        }
    }
    private static buildWant(tool: ToolItem): Want {
        const params: Record<string, Object> = {};
        params[PARAM_TOOL_ID] = tool.id;
        params[PARAM_TOOL_URL] = tool.url;
        params[PARAM_TOOL_TITLE] = tool.name;
        const want: Want = {
            bundleName: DesktopShortcutManager.BUNDLE_NAME,
            moduleName: DesktopShortcutManager.MODULE_NAME,
            abilityName: DesktopShortcutManager.ABILITY_NAME,
            parameters: params
        };
        return want;
    }
    private static describeAddError(code: number): string {
        if (code === 1006620003) {
            return '该应用已经添加过桌面快捷方式';
        }
        if (code === 1006620004) {
            return '最多只能添加 ' + DesktopShortcutManager.MAX_COUNT + ' 个桌面快捷方式';
        }
        if (code === 1006620005) {
            return '快捷方式校验未通过，请稍后重试';
        }
        if (code === 1006620006) {
            return '校验已过期，请重新点击添加';
        }
        if (code === 1006620007) {
            return '已取消添加';
        }
        if (code === 801) {
            return '当前设备不支持桌面快捷方式（模拟器请使用真机）';
        }
        if (code === 1006620002) {
            return '快捷方式服务异常，请稍后重试';
        }
        return '添加失败（错误码 ' + code + '）';
    }
    private static describeRemoveError(code: number): string {
        if (code === 1006620013) {
            return '已取消删除';
        }
        if (code === 1006620011) {
            return '页面上下文异常，请重试';
        }
        if (code === 1006620012) {
            return '快捷方式 ID 无效';
        }
        if (code === 801) {
            return '当前设备不支持应用内移除，请在桌面长按图标删除';
        }
        return '移除失败（错误码 ' + code + '）';
    }
    // ==================== 图标生成 ====================
    /**
     * 准备快捷方式图标：统一转成沙箱内的 PNG，并保证不超过 100KB。
     */
    private static async prepareIcon(ctx: common.UIAbilityContext, tool: ToolItem): Promise<string> {
        const dir: string = ctx.filesDir + '/' + DesktopShortcutManager.ICON_DIR_NAME;
        if (!DesktopShortcutManager.ensureDir(dir)) {
            throw new Error('create shortcut icon dir failed');
        }
        const fileName: string = DesktopShortcutManager.safeFileName(tool.id) + '.png';
        const path: string = dir + '/' + fileName;
        if (DesktopShortcutManager.fileExists(path)) {
            return path;
        }
        let source: image.PixelMap | undefined = undefined;
        try {
            source = await DesktopShortcutManager.resolvePixelMap(ctx, tool);
        }
        catch (e) {
            console.error('resolvePixelMap error', JSON.stringify(e));
        }
        // 统一绘制成 192x192 的方形图标
        let icon: image.PixelMap | undefined = DesktopShortcutManager.drawSquareIcon(source, tool);
        if (icon === undefined) {
            icon = source;
        }
        if (icon === undefined) {
            icon = await DesktopShortcutManager.loadAppIcon(ctx);
        }
        if (icon === undefined) {
            throw new Error('create icon pixel map failed');
        }
        const bytes: ArrayBuffer = await DesktopShortcutManager.encodePng(icon);
        DesktopShortcutManager.writeFile(path, bytes);
        return path;
    }
    /** 解析应用自身图标：用户上传的图片 → 内置媒体资源 */
    private static async resolvePixelMap(ctx: common.UIAbilityContext, tool: ToolItem): Promise<image.PixelMap | undefined> {
        if (tool.icon !== '') {
            if (tool.icon.startsWith('file://') || tool.icon.startsWith('content://') || tool.icon.startsWith('/')) {
                const file: fs.File = fs.openSync(tool.icon, fs.OpenMode.READ_ONLY);
                try {
                    const decoder: image.ImageSource = image.createImageSource(file.fd);
                    try {
                        return await decoder.createPixelMap();
                    }
                    finally {
                        decoder.release();
                    }
                }
                finally {
                    fs.closeSync(file);
                }
            }
            const media: Uint8Array = await ctx.resourceManager.getMediaContent({ get id() {
                    return typeof __getResourceId__ === "function" ? __getResourceId__(this) : -1;
                }, "type": -1, params: ['app.media.' + tool.icon], "bundleName": "com.aitransformer.bowenapp", "moduleName": "entry" });
            return await DesktopShortcutManager.decode(media);
        }
        return undefined;
    }
    private static async decode(media: Uint8Array): Promise<image.PixelMap> {
        const buffer: ArrayBuffer = media.buffer as ArrayBuffer;
        const decoder: image.ImageSource = image.createImageSource(buffer);
        try {
            return await decoder.createPixelMap();
        }
        finally {
            decoder.release();
        }
    }
    private static async loadAppIcon(ctx: common.UIAbilityContext): Promise<image.PixelMap | undefined> {
        try {
            const media: Uint8Array = await ctx.resourceManager.getMediaContent({ "id": 16777257, "type": 20000, params: [], "bundleName": "com.aitransformer.bowenapp", "moduleName": "entry" });
            return await DesktopShortcutManager.decode(media);
        }
        catch (e) {
            console.error('loadAppIcon error', JSON.stringify(e));
            return undefined;
        }
    }
    /**
     * 把源图（可为空）绘制成 192x192 方形图标。
     * 源图为空时用主题色 + 名称前两个字生成占位图标。
     */
    private static drawSquareIcon(source: image.PixelMap | undefined, tool: ToolItem): image.PixelMap | undefined {
        try {
            const size: number = DesktopShortcutManager.ICON_START_SIZE;
            const canvas: OffscreenCanvas = new OffscreenCanvas(size, size);
            const c2d: OffscreenCanvasRenderingContext2D = canvas.getContext('2d', new RenderingContextSettings(true));
            if (source !== undefined) {
                const info: image.ImageInfo = source.getImageInfoSync();
                const width: number = info.size.width;
                const height: number = info.size.height;
                if (width > 0 && height > 0 && width !== height) {
                    // 非正方形时按短边居中裁剪，避免图标被拉伸变形
                    const side: number = Math.min(width, height);
                    c2d.drawImage(source, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
                }
                else {
                    c2d.drawImage(source, 0, 0, size, size);
                }
            }
            else {
                c2d.fillStyle = DesktopShortcutManager.iconColor(tool.name);
                c2d.fillRect(0, 0, size, size);
                c2d.fillStyle = '#FFFFFF';
                c2d.font = 'bold ' + Math.floor(size * 0.42).toString() + 'px sans-serif';
                c2d.textAlign = 'center';
                c2d.textBaseline = 'middle';
                const initials: string = tool.name.length <= 2 ? tool.name : tool.name.substring(0, 2);
                c2d.fillText(initials, size / 2, size / 2);
            }
            return c2d.getPixelMap(0, 0, size, size);
        }
        catch (e) {
            console.error('drawSquareIcon error', JSON.stringify(e));
            return undefined;
        }
    }
    /** 编码为 PNG，必要时缩小以满足 100KB 限制 */
    private static async encodePng(pixelMap: image.PixelMap): Promise<ArrayBuffer> {
        const packer: image.ImagePacker = image.createImagePacker();
        try {
            const option: image.PackingOption = { format: 'image/png', quality: 100 };
            let buffer: ArrayBuffer = await packer.packToData(pixelMap, option);
            let currentSize: number = DesktopShortcutManager.ICON_START_SIZE;
            while (buffer.byteLength > DesktopShortcutManager.ICON_MAX_BYTES &&
                currentSize > DesktopShortcutManager.ICON_MIN_SIZE) {
                try {
                    const ratio: number = 0.75;
                    await pixelMap.scale(ratio, ratio);
                    currentSize = Math.floor(currentSize * ratio);
                }
                catch (e) {
                    console.error('encodePng scale error', JSON.stringify(e));
                    break;
                }
                buffer = await packer.packToData(pixelMap, option);
            }
            return buffer;
        }
        finally {
            packer.release();
        }
    }
    private static iconColor(name: string): string {
        const colors: string[] = ['#3B82F6', '#059669', '#EA580C', '#7C3AED', '#0891B2', '#E11D48', '#6366F1', '#EC4899'];
        let hash: number = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    }
    private static safeFileName(id: string): string {
        let result: string = '';
        for (let i = 0; i < id.length && result.length < 40; i++) {
            const code: number = id.charCodeAt(i);
            const isNumber: boolean = code >= 48 && code <= 57;
            const isUpper: boolean = code >= 65 && code <= 90;
            const isLower: boolean = code >= 97 && code <= 122;
            result += (isNumber || isUpper || isLower) ? id.charAt(i) : '_';
        }
        return result === '' ? 'shortcut' : result;
    }
    private static ensureDir(dir: string): boolean {
        try {
            if (DesktopShortcutManager.fileExists(dir)) {
                return true;
            }
            fs.mkdirSync(dir, true);
            return true;
        }
        catch (e) {
            console.error('ensureDir error', JSON.stringify(e));
            return false;
        }
    }
    private static fileExists(path: string): boolean {
        try {
            return fs.accessSync(path);
        }
        catch (e) {
            return false;
        }
    }
    private static writeFile(path: string, data: ArrayBuffer): void {
        if (DesktopShortcutManager.fileExists(path)) {
            fs.unlinkSync(path);
        }
        const file: fs.File = fs.openSync(path, fs.OpenMode.READ_WRITE | fs.OpenMode.CREATE | fs.OpenMode.TRUNC);
        try {
            fs.writeSync(file.fd, data);
        }
        finally {
            fs.closeSync(file);
        }
    }
    // ==================== 本地缓存 ====================
    private static readCache(ctx: common.UIAbilityContext): PinnedShortcut[] {
        try {
            const prefs: preferences.Preferences = preferences.getPreferencesSync(ctx, { name: DesktopShortcutManager.PREF_NAME });
            const stored: string = prefs.getSync(DesktopShortcutManager.PINNED_KEY, '[]') as string;
            if (stored === '' || stored === '[]') {
                return [];
            }
            const parsed: PinnedShortcut[] = JSON.parse(stored) as PinnedShortcut[];
            const result: PinnedShortcut[] = [];
            for (let i = 0; i < parsed.length; i++) {
                result.push(parsed[i]);
            }
            return result;
        }
        catch (e) {
            console.error('read pinned cache error', JSON.stringify(e));
            return [];
        }
    }
    private static writeCache(ctx: common.UIAbilityContext, list: PinnedShortcut[]): void {
        try {
            const prefs: preferences.Preferences = preferences.getPreferencesSync(ctx, { name: DesktopShortcutManager.PREF_NAME });
            prefs.putSync(DesktopShortcutManager.PINNED_KEY, JSON.stringify(list));
            prefs.flushSync();
        }
        catch (e) {
            console.error('write pinned cache error', JSON.stringify(e));
        }
    }
}
