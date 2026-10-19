if (!("finalizeConstruction" in ViewPU.prototype)) {
    Reflect.set(ViewPU.prototype, "finalizeConstruction", () => { });
}
interface UpdateDialog_Params {
    controller?: CustomDialogController;
    isChecked?: boolean;
    releaseItems?: ReleaseItem[];
}
import type common from "@ohos:app.ability.common";
import preferences from "@ohos:data.preferences";
const VERSION_NAME: string = '12.0.0';
const PREF_KEY_PREFIX: string = 'update_dialog_dismissed_';
interface ReleaseItem {
    title: string;
    detail: string;
}
export class UpdateDialog extends ViewPU {
    constructor(parent, params, __localStorage, elmtId = -1, paramsLambda = undefined, extraInfo) {
        super(parent, __localStorage, elmtId, extraInfo);
        if (typeof paramsLambda === "function") {
            this.paramsGenerator_ = paramsLambda;
        }
        this.controller = undefined;
        this.__isChecked = new ObservedPropertySimplePU(false, this, "isChecked");
        this.releaseItems = [
            {
                title: '桌面快捷方式，常用应用一键直达',
                detail: '进入「编辑」后，每个应用图标右下角都会出现蓝色「+」，点击即可把该应用添加到桌面。' +
                    '自带的 AI 应用和你自己添加的应用都支持，图标与名称直接取自应用本身。' +
                    '受系统限制，单个应用最多添加 2 个桌面快捷方式；已添加的图标会显示绿色「✓」，点击可移除。'
            },
            {
                title: '深色模式高级选项，网页不再被强制反色',
                detail: '「深色模式」下新增「高级选项」折叠栏，可选择「全局深色（默认）」或「仅应用深色」。' +
                    '选择「仅应用深色」后，应用界面依然是深色，但网页会保留原本的浅色配色，不再被强制翻转。'
            },
            {
                title: '细节优化',
                detail: '快捷方式启动应用后会直接打开对应网页，热启动同样生效；版本信息与更新日志同步至 12.0.0。'
            }
        ];
        this.setInitiallyProvidedValue(params);
        this.finalizeConstruction();
    }
    setInitiallyProvidedValue(params: UpdateDialog_Params) {
        if (params.controller !== undefined) {
            this.controller = params.controller;
        }
        if (params.isChecked !== undefined) {
            this.isChecked = params.isChecked;
        }
        if (params.releaseItems !== undefined) {
            this.releaseItems = params.releaseItems;
        }
    }
    updateStateVars(params: UpdateDialog_Params) {
    }
    purgeVariableDependenciesOnElmtId(rmElmtId) {
        this.__isChecked.purgeDependencyOnElmtId(rmElmtId);
    }
    aboutToBeDeleted() {
        this.__isChecked.aboutToBeDeleted();
        SubscriberManager.Get().delete(this.id__());
        this.aboutToBeDeletedInternal();
    }
    private controller?: CustomDialogController;
    setController(ctr: CustomDialogController) {
        this.controller = ctr;
    }
    private __isChecked: ObservedPropertySimplePU<boolean>;
    get isChecked() {
        return this.__isChecked.get();
    }
    set isChecked(newValue: boolean) {
        this.__isChecked.set(newValue);
    }
    private releaseItems: ReleaseItem[];
    initialRender() {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.width('100%');
            Column.padding(24);
            Column.backgroundColor('#FFFFFF');
            Column.borderRadius(20);
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            // Header
            Column.create();
            // Header
            Column.width('100%');
            // Header
            Column.padding({ top: 8, bottom: 12 });
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('v' + VERSION_NAME + ' 版本更新日志');
            Text.fontSize(20);
            Text.fontWeight(FontWeight.Bold);
            Text.fontColor('#FF1E293B');
            Text.textAlign(TextAlign.Center);
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('桌面快捷方式 · 深色模式高级选项');
            Text.fontSize(14);
            Text.fontColor('#FF64748B');
            Text.margin({ top: 6 });
        }, Text);
        Text.pop();
        // Header
        Column.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Divider.create();
            Divider.width('100%');
            Divider.color('#FFF1F5F9');
        }, Divider);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Scroll.create();
            Scroll.width('100%');
            Scroll.height(300);
            Scroll.scrollBar(BarState.Auto);
        }, Scroll);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.width('100%');
            Column.padding({ top: 14, right: 4 });
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            ForEach.create();
            const forEachItemGenFunction = _item => {
                const item = _item;
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Column.create();
                    Column.width('100%');
                    Column.margin({ bottom: 16 });
                }, Column);
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Row.create();
                    Row.width('100%');
                    Row.alignItems(VerticalAlign.Top);
                }, Row);
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Text.create('');
                    Text.width(8);
                    Text.height(8);
                    Text.borderRadius(4);
                    Text.backgroundColor('#FF3B82F6');
                    Text.margin({ top: 6 });
                }, Text);
                Text.pop();
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Text.create(item.title);
                    Text.fontSize(15);
                    Text.fontWeight(FontWeight.Medium);
                    Text.fontColor('#FF1E293B');
                    Text.margin({ left: 8 });
                    Text.layoutWeight(1);
                }, Text);
                Text.pop();
                Row.pop();
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Text.create(item.detail);
                    Text.fontSize(14);
                    Text.fontColor('#FF475569');
                    Text.lineHeight(22);
                    Text.width('100%');
                    Text.margin({ top: 6, left: 16 });
                }, Text);
                Text.pop();
                Column.pop();
            };
            this.forEachUpdateFunction(elmtId, this.releaseItems, forEachItemGenFunction, (item: ReleaseItem) => item.title, false, false);
        }, ForEach);
        ForEach.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('感谢您一路相伴，新版 ' + VERSION_NAME + ' 已就绪，迎接全新体验！');
            Text.fontSize(14);
            Text.fontColor('#FF64748B');
            Text.lineHeight(22);
            Text.width('100%');
            Text.margin({ top: 4 });
        }, Text);
        Text.pop();
        Column.pop();
        Scroll.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Divider.create();
            Divider.width('100%');
            Divider.color('#FFF1F5F9');
            Divider.margin({ top: 8 });
        }, Divider);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.width('100%');
            Row.padding({ top: 12, bottom: 8 });
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Checkbox.create({ name: 'dontShowAgain', group: 'updateGroup' });
            Checkbox.width(20);
            Checkbox.height(20);
            Checkbox.select(this.isChecked);
            Checkbox.selectedColor('#FF3B82F6');
            Checkbox.onChange((value: boolean) => {
                this.isChecked = value;
            });
        }, Checkbox);
        Checkbox.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('当前版本不再弹出');
            Text.fontSize(14);
            Text.fontColor('#FF475569');
            Text.margin({ left: 8 });
            Text.layoutWeight(1);
            Text.onClick(() => {
                this.isChecked = !this.isChecked;
            });
        }, Text);
        Text.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithChild();
            Button.width('100%');
            Button.height(44);
            Button.backgroundColor('#FF3B82F6');
            Button.borderRadius(22);
            Button.type(ButtonType.Capsule);
            Button.margin({ top: 4, bottom: 8 });
            Button.onClick(() => {
                if (this.isChecked) {
                    this.saveDismissPreference();
                }
                this.controller?.close();
            });
        }, Button);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('我知道了');
            Text.fontSize(16);
            Text.fontWeight(FontWeight.Medium);
            Text.fontColor('#FFFFFF');
        }, Text);
        Text.pop();
        Button.pop();
        Column.pop();
    }
    saveDismissPreference(): void {
        try {
            let ctx: common.UIAbilityContext = getContext(this) as common.UIAbilityContext;
            let prefs: preferences.Preferences = preferences.getPreferencesSync(ctx, { name: 'updateDialogPrefs' });
            prefs.putSync(PREF_KEY_PREFIX + VERSION_NAME, true);
            prefs.flushSync();
        }
        catch (e) {
            console.error('saveDismissPreference error', JSON.stringify(e));
        }
    }
    rerender() {
        this.updateDirtyElements();
    }
}
