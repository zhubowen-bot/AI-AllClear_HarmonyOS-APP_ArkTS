import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';

const VERSION_NAME: string = '12.0.0';
const PREF_KEY_PREFIX: string = 'update_dialog_dismissed_';

interface ReleaseItem {
  title: string;
  detail: string;
}

@CustomDialog
export struct UpdateDialog {
  controller?: CustomDialogController;

  @State isChecked: boolean = false;

  private releaseItems: ReleaseItem[] = [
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

  build() {
    Column() {
      // Header
      Column() {
        Text('v' + VERSION_NAME + ' 版本更新日志')
          .fontSize(20)
          .fontWeight(FontWeight.Bold)
          .fontColor('#FF1E293B')
          .textAlign(TextAlign.Center)

        Text('桌面快捷方式 · 深色模式高级选项')
          .fontSize(14)
          .fontColor('#FF64748B')
          .margin({ top: 6 })
      }
      .width('100%')
      .padding({ top: 8, bottom: 12 })

      Divider()
        .width('100%')
        .color('#FFF1F5F9')

      Scroll() {
        Column() {
          ForEach(this.releaseItems, (item: ReleaseItem) => {
            Column() {
              Row() {
                Text('')
                  .width(8)
                  .height(8)
                  .borderRadius(4)
                  .backgroundColor('#FF3B82F6')
                  .margin({ top: 6 })

                Text(item.title)
                  .fontSize(15)
                  .fontWeight(FontWeight.Medium)
                  .fontColor('#FF1E293B')
                  .margin({ left: 8 })
                  .layoutWeight(1)
              }
              .width('100%')
              .alignItems(VerticalAlign.Top)

              Text(item.detail)
                .fontSize(14)
                .fontColor('#FF475569')
                .lineHeight(22)
                .width('100%')
                .margin({ top: 6, left: 16 })
            }
            .width('100%')
            .margin({ bottom: 16 })
          }, (item: ReleaseItem) => item.title)

          Text('感谢您一路相伴，新版 ' + VERSION_NAME + ' 已就绪，迎接全新体验！')
            .fontSize(14)
            .fontColor('#FF64748B')
            .lineHeight(22)
            .width('100%')
            .margin({ top: 4 })
        }
        .width('100%')
        .padding({ top: 14, right: 4 })
      }
      .width('100%')
      .height(300)
      .scrollBar(BarState.Auto)

      Divider()
        .width('100%')
        .color('#FFF1F5F9')
        .margin({ top: 8 })

      Row() {
        Checkbox({ name: 'dontShowAgain', group: 'updateGroup' })
          .width(20)
          .height(20)
          .select(this.isChecked)
          .selectedColor('#FF3B82F6')
          .onChange((value: boolean) => {
            this.isChecked = value;
          })

        Text('当前版本不再弹出')
          .fontSize(14)
          .fontColor('#FF475569')
          .margin({ left: 8 })
          .layoutWeight(1)
          .onClick(() => {
            this.isChecked = !this.isChecked;
          })
      }
      .width('100%')
      .padding({ top: 12, bottom: 8 })

      Button() {
        Text('我知道了')
          .fontSize(16)
          .fontWeight(FontWeight.Medium)
          .fontColor('#FFFFFF')
      }
      .width('100%')
      .height(44)
      .backgroundColor('#FF3B82F6')
      .borderRadius(22)
      .type(ButtonType.Capsule)
      .margin({ top: 4, bottom: 8 })
      .onClick(() => {
        if (this.isChecked) {
          this.saveDismissPreference();
        }
        this.controller?.close();
      })
    }
    .width('100%')
    .padding(24)
    .backgroundColor('#FFFFFF')
    .borderRadius(20)
  }

  saveDismissPreference(): void {
    try {
      let ctx: common.UIAbilityContext = getContext(this) as common.UIAbilityContext;
      let prefs: preferences.Preferences = preferences.getPreferencesSync(ctx, { name: 'updateDialogPrefs' });
      prefs.putSync(PREF_KEY_PREFIX + VERSION_NAME, true);
      prefs.flushSync();
    } catch (e) {
      console.error('saveDismissPreference error', JSON.stringify(e));
    }
  }
}
