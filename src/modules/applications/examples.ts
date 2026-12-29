import type { ChecklistGroup } from "./requirements";
import type { ApplicationStep } from "./types";

type Text = { zh: string; en: string };

export const applicationExamples: {
  id: string;
  title: Text;
  description: Text;
  groups: ChecklistGroup[];
  steps: ApplicationStep[];
}[] = [
  {
    id: "tide-book",
    title: { zh: "潮线拓印 · 艺术书驻留", en: "Tide Marks · Artist’s Book Residency" },
    description: {
      zh: "在四周内用海边采集的纹理做一本手工书。试着为作品集补一份折页样稿。",
      en: "Make a handbound book from coastal textures in four weeks. Try adding a foldout mock-up to your portfolio.",
    },
    groups: [
      {
        id: "portfolio", zh: "作品集", en: "Portfolio",
        items: [
          {
            id: "portfolio", kind: "file", source: "explicit", zh: "近期作品集", en: "Recent portfolio",
            note: { zh: "选 6 件近作，至少一件展示书籍装帧。", en: "Choose six recent works, including at least one example of bookbinding." },
          },
          {
            id: "portfolio-review", kind: "check", source: "suggested", zh: "核对图注", en: "Check captions",
            note: { zh: "逐页核对作品年份、纸张和展开尺寸。", en: "Check the year, paper stock and unfolded dimensions on each page." },
          },
        ],
      },
      {
        id: "proposal", zh: "项目计划", en: "Project proposal",
        items: [
          {
            id: "proposal", kind: "file", source: "explicit", zh: "项目计划书", en: "Project proposal",
            note: { zh: "限 2 页，写明采集、拓印和装订各用几天。", en: "Use up to two pages to plan time for collecting, printing and binding." },
          },
          {
            id: "proposal-method", kind: "check", source: "explicit", zh: "说明拓印方法", en: "Explain your rubbing technique",
            note: { zh: "登记计划书后，再读一遍，确认写清了如何把纹理转印到纸上。", en: "After registering the proposal, check that it explains how you transfer textures to paper." },
          },
          {
            id: "custom-paper", kind: "file", source: "custom", zh: "纸张测试照片", en: "Paper test photos",
            note: { zh: "自己补充的材料。并排放两种纸的试印效果，方便比较。", en: "A personal addition. Place test prints on two paper stocks side by side for comparison." },
          },
        ],
      },
      {
        id: "submission", zh: "申请与核对", en: "Application checks",
        items: [
          {
            id: "format", kind: "check", source: "explicit", zh: "核对文件大小", en: "Check file size",
            note: { zh: "合并成一份 PDF 后，确认文件不超过 10 MB。", en: "Combine the materials into one PDF and check that it is no larger than 10 MB." },
          },
          {
            id: "review-submission", kind: "check", source: "suggested", zh: "预览最终文件", en: "Preview the final file",
            note: { zh: "按阅读顺序翻一遍，留意跨页图有没有被裁切。", en: "Page through the PDF in reading order and look for cropped spreads." },
          },
        ],
      },
    ],
    steps: [{ item_id: "portfolio", state: "done" }, { item_id: "proposal", state: "done" }],
  },
  {
    id: "night-radio",
    title: { zh: "夜航电台 · 声音交换驻留", en: "Night Radio · Sound Exchange Residency" },
    description: {
      zh: "赴海外电台驻留六周，与居民共创声音地图。试着勾选一项，观察各类进度如何变化。",
      en: "Spend six weeks at a radio station abroad making a sound map with residents. Tick an item to see how progress changes.",
    },
    groups: [
      {
        id: "visa", zh: "签证材料", en: "Visa documents",
        items: [
          {
            id: "passport", kind: "file", source: "explicit", zh: "护照资料页", en: "Passport copy",
            note: { zh: "原件留在设备上。登记前，先从文件名中删去证件号码。", en: "Keep the original on your device. Remove any passport number from the file name before registering it." },
          },
          {
            id: "invitation", kind: "file", source: "explicit", zh: "电台邀请函", en: "Invitation from the station",
            note: { zh: "收到邀请函后，核对姓名拼写和六周驻留的起止日期。", en: "Check the spelling of your name and the start and end dates of the six-week stay." },
          },
          {
            id: "validity", kind: "check", source: "suggested", zh: "核对入境要求", en: "Review entry requirements",
            note: { zh: "证件要求因目的地而异，请查阅目的地官方说明。", en: "Requirements vary by destination. Check the destination’s official guidance." },
          },
        ],
      },
      {
        id: "references", zh: "推荐材料", en: "References",
        items: [
          {
            id: "referees", kind: "check", source: "explicit", zh: "确认推荐人邮箱", en: "Confirm the referee’s email",
            note: { zh: "请一位熟悉你声音作品的合作者确认收信地址。", en: "Ask one collaborator who knows your sound work to confirm their email address." },
          },
          {
            id: "reference-review", kind: "check", source: "suggested", zh: "确认推荐邀请已送达", en: "Check that the invitation arrived",
            note: { zh: "推荐人单独提交推荐信。收到邀请后，请对方确认截止时间。", en: "The referee submits the letter separately. Ask them to confirm the deadline once the invitation arrives." },
          },
        ],
      },
      {
        id: "submission", zh: "申请与核对", en: "Application checks",
        items: [
          {
            id: "format", kind: "check", source: "explicit", zh: "试听音频样本", en: "Listen to the audio sample",
            note: { zh: "播放完整片段，确认时长不超过 3 分钟，开头和结尾都清晰。", en: "Play the whole clip. Check that it runs no longer than three minutes and both ends sound clear." },
          },
          {
            id: "custom-access", kind: "check", source: "custom", zh: "测试试听链接", en: "Test the listening link",
            note: { zh: "自己加的提醒。用无痕窗口打开链接，确认评审无需登录就能播放。", en: "A personal reminder. Open the link in a private window to check that reviewers can listen without signing in." },
          },
        ],
      },
    ],
    steps: [
      { item_id: "passport", state: "done" },
      { item_id: "referees", state: "done" },
      { item_id: "reference-review", state: "done" },
      { item_id: "format", state: "done" },
    ],
  },
];
