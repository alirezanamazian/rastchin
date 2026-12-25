export const PLUGINS = [
  'Emoji', 'Sup', 'Sub', 'TOC', 'Ins', 'Mark', 'Katex', 'Mermaid', 'Abbr', 'Deflist', 'Footnote', 'TaskLists', 'Alert',
]

const DEFAULTS = {
  enable: true,
  centered: true,
  refresh: true,
  folders: true,
  sidebar: true,
  theme: 'auto',
  language: chrome.i18n.getUILanguage().startsWith('fa') ? 'fa' : 'en',
  plugins: PLUGINS,
}

export const loadSettings = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get()) })

const TEXT = {
  en: {
    enable: 'Enable', centered: 'Centered page', wide: 'Full width', refresh: 'Auto refresh', folders: 'Open folders', theme: 'Theme',
    light: 'Light', dark: 'Dark', auto: 'Auto', plugins: 'Plugins', language: 'Language', reset: 'Reset settings', on: 'on',
    access: 'Local files are blocked. Turn on “Allow access to file URLs” in the extension details.', openDetails: 'Open details',
    Emoji: 'Emoji', Sup: 'Superscript', Sub: 'Subscript', TOC: 'Contents list', Ins: 'Insert', Mark: 'Highlight', Katex: 'Formula',
    Mermaid: 'Diagram', Abbr: 'Abbreviation', Deflist: 'Definition', Footnote: 'Footnote', TaskLists: 'Task list', Alert: 'Alert box',
    contents: 'Contents', files: 'Files', filter: 'Filter files and headings', up: 'Parent folder', sidebar: 'Sidebar',
    raw: 'Original text', top: 'Back to top', copy: 'Copy', copied: 'Copied', failed: 'Copy failed', image: 'Enlarge image',
    pick: 'Choose a file from the sidebar.', nothing: 'Nothing matches.', partial: 'Only the first 200 folders were searched.',
    noFolder: 'This folder cannot be read.', tools: 'Page tools',
    note: 'Note', tip: 'Tip', important: 'Important', warning: 'Warning', caution: 'Caution',
  },
  fa: {
    enable: 'فعال', centered: 'صفحهٔ وسط‌چین', wide: 'تمام‌عرض', refresh: 'به‌روزرسانی خودکار', folders: 'باز کردن پوشه‌ها', theme: 'پوسته',
    light: 'روشن', dark: 'تیره', auto: 'خودکار', plugins: 'افزونه‌ها', language: 'زبان', reset: 'بازنشانی تنظیمات', on: 'روشن',
    access: 'دسترسی به فایل‌های محلی بسته است. در صفحهٔ جزئیات افزونه، Allow access to file URLs را روشن کن.', openDetails: 'باز کردن جزئیات',
    Emoji: 'ایموجی', Sup: 'بالانویس', Sub: 'زیرنویس', TOC: 'فهرست', Ins: 'درج', Mark: 'هایلایت', Katex: 'فرمول',
    Mermaid: 'نمودار', Abbr: 'مخفف', Deflist: 'تعریف', Footnote: 'پانویس', TaskLists: 'فهرست کارها', Alert: 'کادر هشدار',
    contents: 'فهرست', files: 'فایل‌ها', filter: 'جست‌وجوی فایل و عنوان', up: 'پوشهٔ بالاتر', sidebar: 'نوار کناری',
    raw: 'متن اصلی', top: 'برگشت به بالا', copy: 'کپی', copied: 'کپی شد', failed: 'کپی نشد', image: 'بزرگ کردن تصویر',
    pick: 'یک فایل را از نوار کناری انتخاب کن.', nothing: 'چیزی پیدا نشد.', partial: 'فقط ۲۰۰ پوشهٔ اول جست‌وجو شد.',
    noFolder: 'این پوشه خوانده نمی‌شود.', tools: 'ابزارهای صفحه',
    note: 'نکته', tip: 'پیشنهاد', important: 'مهم', warning: 'هشدار', caution: 'احتیاط',
  },
}
export const translator = (language) => (key) => TEXT[language][key]
