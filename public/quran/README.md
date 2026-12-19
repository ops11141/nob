# مِشكاة — النسخة الأولية

واجهة أولية لمكتبة قرآنية للقراءة والبحث، محفوظة داخل `public/quran` حتى لا تستبدل واجهة NOB الحالية في مرحلة التجربة.

## مصدر النصوص
- `quran-ws/quran-text` — سبع روايات مطبوعة موثقة المصدر.
- تُحمّل ملفات JSON مباشرة من مجلد `data/mushaf` في المستودع الأصلي.
- يتحقق التطبيق من مخطط البيانات ووجود بصمة مصدر قبل اعتماد الملف.
- الروايات الثلاث عشرة الأخرى غير مفعّلة حتى يتوفر نص كامل موثق لكل رواية.

## البحث
- يزيل التشكيل وعلامات الضبط والتطويل من نسخة البحث فقط؛ لا يغيّر النص الأصلي المعروض.
- الوضع الافتراضي يطابق وحدة الكلمة كاملة بعد إزالة التشكيل.
- خيار «تطابق داخل الكلمة» ليس تحليلاً صرفياً ولا بحثاً عن الجذر أو المشتقات.
- عدد الورود هو عدد وحدات الكلمات المطابقة، وعدد الآيات هو عدد الآيات التي تحتوي على تطابق واحد أو أكثر.

## ملاحظات ما قبل الإطلاق
- يلزم اعتماد آلية عرض علامات الوقف والسجود والصفحات والخط الموافق لكل طبعة قبل وصف الواجهة بأنها مطابقة لصفحات المصحف.
- يلزم اختبار العدّ على حالات مرجعية مستقلة لكل رواية، ومراجعة الفروق في ترقيم الآيات.
- لا يُدمج هذا النموذج في الصفحة الرئيسية ولا يُنشر على الفرع الرئيسي قبل مراجعة المستخدم.


## البحث الصرفي ومصادره

- بحث اللِّمّة والجذر مفعّل حالياً لحفص فقط، من ملف فهرس مشتق من **Quranic Arabic Corpus morphology v0.4**.
- سجلّ التحليل الصرفي يتضمن 77,915 مقطع STEM، وتحوّل مواقع الكلمات إلى فهارس كلمات داخل ملف حفص المستخدم في القراءة.
- النسخة المصدرية مثبتة على `taziksh/quran-frequencies@079cdc74cd494ec1b35011363288d80cae047c51`، وملف المصحف على `quran-ws/quran-text@b2531d1d4066e48b77e5d5e1bdd773ba3e7ed800` لتجنب تغير النتائج بصمت عند تحديث الفروع.
- لا يُستخدم هذا الفهرس لإصدار نتائج صرفية لورش أو قالون أو غيرهما؛ لكل رواية يلزم فهرس مطابق لها ومراجعته مستقلاً.

### إشعارات الحقوق المنقولة من ملف المصدر

```text
# Quranic Arabic Corpus (morphology, version 0.4)
# Copyright (C) 2011 Kais Dukes
# License: GNU General Public License
#
# The Quranic Arabic Corpus includes syntactic and morphological
# annotation of the Quran, and builds on the verified Arabic text
# distributed by the Tanzil project.
#
# TERMS OF USE:
# - Permission is granted to copy and distribute verbatim copies
#   of this file, but CHANGING IT IS NOT ALLOWED.
# - This annotation can be used in any website or application,
#   provided its source (the Quranic Arabic Corpus) is clearly
#   indicated, and a link is made to http://corpus.quran.com
#   to enable users to keep track of changes.
# - This copyright notice shall be included in all verbatim copies
#   of the text, and shall be reproduced appropriately in all works
#   derived from or containing substantial portion of this file.

# Tanzil Quran Text (Uthmani, version 1.0.2)
# Copyright (C) 2008-2009 Tanzil.info
# License: Creative Commons BY-ND 3.0 Unported
#
# This copy of quran text is carefully produced, highly
# verified and continuously monitored by a group of specialists
# at Tanzil project.
#
# TERMS OF USE:
# - Permission is granted to copy and distribute verbatim copies
#   of this text, but CHANGING IT IS NOT ALLOWED.
# - This quran text can be used in any website or application,
#   provided its source (Tanzil.info) is clearly indicated, and
#   a link is made to http://tanzil.info to enable users to keep
#   track of changes.
# - This copyright notice shall be included in all verbatim copies
#   of the text, and shall be reproduced appropriately in all files
#   derived from or containing substantial portion of this text.
```

روابط المصادر: [Quranic Arabic Corpus](https://corpus.quran.com/) · [Tanzil](https://tanzil.info/) · [quran-ws/quran-text](https://github.com/quran-ws/quran-text) · [quran-frequencies source snapshot](https://github.com/taziksh/quran-frequencies/tree/079cdc74cd494ec1b35011363288d80cae047c51).


### مطابقة مواضع الكلمات بين المصدرين

أثناء التحقق، ظهرت خمسة مواضع يختلف فيها تقسيم الكلمة بين ملف التحليل الصرفي ونص حفص المستخدم في العرض: 2:181، 8:6، 13:37، 15:7، 37:130. عولجت هذه المواضع على مستوى المقاطع الصرفية وربطها بحدود كلمات النص المعروض، بدلاً من افتراض أن رقم الكلمة متطابق دائماً. تبقى هذه المطابقة بحاجة إلى اختبارات إضافية مستقلة قبل الإطلاق العام.

## منصة البحث الموحدة

- `research-core.js`: لغة استعلام موحدة (`root:`/`جذر:`، `lemma:`، عبارة مقتبسة، قرب `~5`، نفي، سورة/آية/نطاق، مكي/مدني، `نزول:1-20`) مع عدّ الورود والآيات والسور وأسباب المطابقة. ترتيب النزول رواية مشهورة لا حسم قطعي.
- `research-stats.js`: اقتران بقوة إحصائية (PMI وlog-likelihood)، عبارات 2–5 كلمات، بصمة سور مميزة، آيات متقاربة لفظياً/جذرياً/لِمّياً مع سبب ودرجة، توزيع حروف، جُمّل مشرقي/مغربي بتفصيل حرفي، مختبر فرضيات بمحاكاة حتمية البذرة وتصحيح تعدد اختبارات، ومسح اكتشاف استكشافي.
- `research-notebook.js`: محاذاة الروايات السبع آيةً آيةً وكلمةً كلمةً مع كشف اختلاف الترقيم، ودفتر بحث للفرضيات والشواهد والملاحظات والنتائج مع تصدير/استيراد JSON وMarkdown ومشاركة برابط.
- تفسير الكلمات: استنتاج مختصر بحد أقصى نحو 450 كلمة من جميع سياقات الجذر، بدفعات وتقدم ودمج هرمي للجذور فوق 120 آية دون إسقاط شاهد من الفحص، والمعاجم في مستطيل منفصل ولا تُخترع مادة معجمية.
- حدود صريحة: الاقتران والتقارب والأنماط العددية لا تثبت وحدها علاقة معنوية أو قصداً؛ الفرضية التي تُصاغ بعد رؤية النمط استكشافية مهما صغرت قيمة p.
- الاختبارات في `tests/` وتشمل تجميد أداة «مسار القصة القرآنية» حرفياً ببصمات SHA-256.
