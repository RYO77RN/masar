// «عن مسار»: الخصوصية وحقوق المحتوى بكلام قصير، والمصادر والرخص كاملة في قائمة مطوية. راجعها قبل كل نشر.
import { h, en } from '../core/dom.js';
import { APP, DESKTOP } from '../config.js';
import { FEEDS } from '../data/feeds.js';
import { icon } from '../ui/icons.js';
import { pageHeader } from '../ui/components.js';

const ext = (href, text) => h('a', { href, target: '_blank', rel: 'noopener', dir: 'ltr', class: 'pod-channel' }, text);
const file = (href, text) => h('a', { href, target: '_blank', dir: 'ltr', class: 'pod-channel' }, text);
const card = (title, ...body) => h('section', { class: 'card' }, h('h2', null, title), body);
const list = (...rows) => h('ul', null, rows.filter(Boolean).map((r) => h('li', null, r)));

const about = {
  id: 'about',
  path: '/about',
  title: 'الخصوصية والحقوق',
  render() {
    return h('div', { class: 'page doc' },
      h('a', { href: '#/settings', class: 'link back' }, icon('arrowRight', 16), 'الإعدادات'),
      pageHeader('الخصوصية والحقوق', `${APP.name} ${APP.version}`),

      card('خصوصيتك',
        h('p', null, 'كل شي محفوظ على جهازك. بدون حساب وبدون تتبّع.'),
        h('p', null, 'بياناتك ما تطلع من جهازك إلا إذا استخدمت:'),
        list(
          [h('strong', null, 'Gemini: '), 'كلامك وصوتك يروحون لـ Google، ومعهم تقريرك أو نصّك إذا ضغطت زر Gemini فيه. وإذا مفتاحك مجاني، ممكن تستخدم هذا كله لتحسين خدماتها'],
          [h('strong', null, 'التعرّف على الكلام: '), 'بعض المتصفحات، مثل Chrome، ترسل صوتك لخادمها'],
          [h('strong', null, 'البودكاست: '), 'جهازك يتصل بموقع صاحب البرنامج مباشرة'],
          [h('strong', null, 'لقطات الألعاب: '), 'إذا شغّلت لقطة، جهازك يتصل بيوتيوب، وتنطبق عليها ', h('a', { class: 'link', href: 'https://www.youtube.com/t/terms', target: '_blank', rel: 'noopener' }, 'شروط يوتيوب')]),
        DESKTOP ? h('p', null, 'مرة في اليوم يسأل التطبيق GitHub عن رقم آخر نسخة، وما يرسل معه شي من بياناتك. تطفيه من الإعدادات.') : null),

      card('المحتوى',
        list(
          'الكلمات والدروس والقصص مكتوبة لمسار، ومستوياتها تقريبية',
          'ترتيب «أشهر 3000 كلمة» من قائمة NGSL المفتوحة، وليس من قائمة أكسفورد',
          'الكتب تبسيط لأعمال قديمة انتهت حقوقها',
          'لقطات الألعاب ملك أصحابها، وتشتغل من قنواتهم الرسمية في يوتيوب بدون نسخ',
          'الجمل اللي بأجواء الألعاب من كتابة مسار',
          'حقوق البودكاست لأصحابه، وذكر أسمائهم ما يعني أنهم يدعمون مسار',
          'صوت القراءة ذكاء اصطناعي، مو تسجيل شخص',
          'مسار مستقل، وما له علاقة بأكسفورد ولا بأي جهة مذكورة هنا'),
        h('p', null, 'لك محتوى هنا وتبي تعدّله أو تحذفه؟ ', APP.contact ? ['راسلنا: ', h('bdi', null, APP.contact)] : ['تواصل معنا من ', ext(APP.report, new URL(APP.report).host)])),

      h('details', { class: 'card part sources' },
        h('summary', null, h('h2', null, 'المصادر والرخص'), h('span', { class: 'muted small part-when' }, 'اضغط لعرضها')),
        h('div', { class: 'sources-body' },
          h('h3', null, 'أشهر 3000 كلمة'),
          list(
            ['الترتيب من ', ext('https://www.newgeneralservicelist.com/new-general-service-list', 'New General Service List 1.2'), ' (Browne, Culligan, Phillips) برخصة ', ext('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0'), '، مع تعديلات: الإملاء بريطاني، وحذفنا كلمات وأضفنا الأعداد والأيام والشهور وكلمات يومية']),
          h('h3', null, 'الصوتيات'),
          list(
            [ext('https://learningenglish.voanews.com/p/6861.html', 'VOA Learning English'), ': تسمح بإعادة استخدام موادها مع ذكر المصدر، فتقدر تحمّلها'],
            [ext('https://librivox.org/pages/public-domain/', 'LibriVox'), ': كتب مسموعة سجّلها متطوعون. ملك عام في أمريكا، وبعض الدول مدة الحقوق فيها أطول'],
            FEEDS.filter((f) => !f.download).map((f, i) => [i ? '، ' : 'تُسمع من مواقع أصحابها: ', ext(f.site, f.name), ' (', en(f.by), ')']),
            'فحصنا الحلقات آلياً وحذفنا اللي فيها موسيقى كثيرة، وممكن يفوت الفحص شي خفيف'),
          h('h3', null, 'صوت القراءة'),
          list(
            [ext('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro-82M'), ' من hexgrad، برخصة Apache 2.0، ويشتغل على جهازك'],
            ['بيانات التدريب منها ', ext('https://github.com/koniwa/koniwa', 'Koniwa'), ' (CC BY 3.0) و', ext('https://datashare.ed.ac.uk/handle/10283/2353', 'SIWIS'), ' (CC BY 4.0)'],
            [ext('https://github.com/hexgrad/misaki', 'misaki'), ' لقواعد النطق (Apache 2.0) و', ext('https://github.com/microsoft/onnxruntime', 'ONNX Runtime'), ' للتشغيل (MIT)'],
            ['نصوص الرخص: ', file('assets/voice/LICENSE.txt', 'LICENSE.txt')]),
          h('h3', null, 'الشكل والبرمجة'),
          list(
            ['الخطوط برخصة SIL OFL 1.1: ', ext('https://github.com/IBM/plex', 'IBM Plex Sans Arabic'), '، ', ext('https://github.com/RedHatOfficial/Overpass', 'Overpass'), '، ', ext('https://github.com/namelatype/Marhey', 'Marhey'), '، ', ext('https://github.com/Gue3bara/Lemonada', 'Lemonada'), '، ', ext('https://github.com/originaltype/kufam', 'Kufam'), '، ', en('El Messiri')],
            ['الأيقونات من ', ext('https://lucide.dev', 'Lucide'), ' (ISC)'],
            ['مواعيد المراجعة بخوارزمية ', ext('https://github.com/open-spaced-repetition', 'FSRS')],
            globalThis.masarDesktop ? ['نسخة ويندوز مبنية بـ ', ext('https://tauri.app', 'Tauri'), ' و Rust. رخص المكتبات: ', file('assets/app-licenses.txt', 'app-licenses.txt')] : null))));
  },
};

export default [about];
