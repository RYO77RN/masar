// يطبّق الشكل المختار قبل أول رسم، عشان ما تومض الواجهة بالشكل الأصلي (البيانات نفسها تُقرأ بعده بلحظات).
// النسخة هنا يكتبها services/look.js، ومصدر الحقيقة هو profile.look. وتقرأ منها intro.js هل المقدمة مطفأة.
(function () {
  var root = document.documentElement;
  var look = {};
  try { look = JSON.parse(localStorage.getItem('masar.look')) || {}; } catch (e) { /* وضع خاص */ }
  var dark = matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.skin = look.skin || 'road';
  root.dataset.theme = look.fixed || (look.mode === 'light' || look.mode === 'dark' ? look.mode : dark ? 'dark' : 'light');
}());
