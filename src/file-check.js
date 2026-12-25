// الوحدات (ES modules) لا تعمل عند فتح index.html مباشرة، فنوضّح للمستخدم الطريقة الصحيحة
if (location.protocol === 'file:') {
  document.querySelector('.boot-msg').textContent = 'افتح الموقع من اختصار «مسار» على سطح المكتب، أو بدبل كليك على start.bat. لا تفتح index.html مباشرة.';
}
