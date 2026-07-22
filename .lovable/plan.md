## الهدف
تحويل واجهة التطبيق إلى تجربة عصبية غامرة تتمحور حول "عقل نابض" تفاعلي، مع الحفاظ الكامل على منطق التمارين العشرة، مسارات TanStack، متجر Zustand (`useHistory`, `useBestScores`, `useDailyChallenge`)، وحسابات النتائج والتقدّم.

## الفلسفة البصرية
- خلفية داكنة عميقة (Deep Neural) بديلًا عن `bg-paper` الحالي، مع الحفاظ على وضع `paper` كخيار قراءة إن لزم.
- لوحة ألوان: خلفية `#050a12` / `#0a1420`، أسطح زجاجية شفافة، توهج teal-cyan (`#2fd4bf`) وamber دافئ (`#e8b567`) كنبضات نشاط، نص بألوان `#e8f1ee` و`#8fa8a2`.
- خطوط: الإبقاء على Cairo + IBM Plex Sans Arabic + Space Grotesk (موجودة).
- Glassmorphism محسوب، توهجات ناعمة، جسيمات دقيقة، بدون نيون صارخ.

## المكوّن المركزي: `InteractiveBrain`
مكوّن Canvas 2D خفيف (بدون WebGL/Three.js لضمان الأداء) في `src/components/brain/InteractiveBrain.tsx` يرسم:
- شبكة عُقد عصبية موزّعة على شكل نصفَي دماغ.
- خطوط اتصال تنبض بموجات ضوئية.
- جسيمات صغيرة تتبع مؤشر الماوس/اللمس (مع throttling).
- يقبل prop `state: "idle" | "focus" | "training" | "success" | "error" | "completed"` لتغيير كثافة النشاط، اللون، وسرعة النبض.
- يحترم `prefers-reduced-motion` بإيقاف الحركة وعرض إطار ثابت أنيق.
- `IntersectionObserver` لإيقاف الرسم خارج الشاشة.
- كثافة الجسيمات تنخفض تلقائيًا على الشاشات الصغيرة.

سياق React `BrainStateContext` لتحديث حالة العقل من صفحات التمارين دون تعديل منطق الألعاب.

## الصوت: `useNeuralAudio`
- Web Audio API (بدون مكتبات) في `src/lib/neuralAudio.ts`.
- لا صوت قبل أوّل تفاعل. زر كتم/تشغيل ثابت في الهيدر يخزّن التفضيل في localStorage.
- أصوات: ambient hum (اختياري)، start, correct, wrong, complete — كلها Oscillator + envelope قصير.

## الصفحات

### `src/routes/__root.tsx`
- خلفية جديدة داكنة، Provider للـBrainState وللصوت، Cursor glow (Desktop فقط عبر media query pointer:fine).
- الحفاظ على meta وخطوط.

### `src/screens/Home.tsx` (Brain Dashboard)
- Hero: `InteractiveBrain` كبير في المنتصف مع headline "درّب عقلك. طوّر تركيزك."
- زران: "ابدأ تمرين اليوم" (يربط بتحدي اليوم) و"استكشف التمارين" (scroll).
- شبكة التمارين معاد تصميمها ببطاقات زجاجية مع hover magnetic خفيف وتوهج مطابق لأيقونة كل تمرين.
- `DailyChallengeCard` بأسلوب زجاجي جديد.

### `src/screens/PlayPage.tsx` + `src/games/*`
- Wrapper موحّد `NeuralSessionShell` يضيف خلفية عصبية خفيفة، شريط تقدّم بصري، ومؤشر حالة ذهنية ("استعد/ركّز/تذكّر/أحسنت").
- Wrapper يستقبل callback لتحديث BrainState. **لا يُعدَّل منطق أي لعبة**؛ فقط الغلاف البصري والألوان عبر tokens.
- كل لعبة تحتفظ بمكوّنها ومنطقها؛ نغيّر classNames للأسطح والألوان فقط.

### `src/screens/Progress.tsx` → "خريطة تطور عقلك"
- بطاقة علوية: المستوى، السلسلة، إجمالي التمارين، أفضل النتائج (محسوبة من `useHistory` الحالي).
- `NeuralSkillMap`: SVG مع نقاط لكل تمرين، نصف قطر النقطة يعكس عدد المحاولات، توهجها يعكس أحدث نتيجة، وخطوط تربط التمارين المتقاربة في الفئة.
- الحفاظ على `TrendChart` الحالي أسفل كل تمرين لكن بستايل داكن.

### `src/components/Header.tsx`
- شفافية زجاجية، لوغو نابض صغير (InteractiveBrain mini)، زر صوت، رابط التقدّم.

## Motion
- استخدام `framer-motion` الموجود بالفعل: page transitions، staggered reveals للبطاقات، spring على الأزرار.
- لا scroll hijacking. كل الحركات تحترم `prefers-reduced-motion`.

## RTL والوصول
- الإبقاء على `dir="rtl"` والخطوط.
- التأكد من أن الأسهم والأيقونات الاتجاهية (Header back) صحيحة.
- تباين ألوان AA على الخلفية الداكنة.

## التنفيذ التقني (تفاصيل للمطور)
1. تحديث `src/styles.css`: إضافة tokens جديدة (`--color-void`, `--color-surface-glass`, `--color-neural-teal`, `--color-neural-amber`, `--color-neural-line`)، keyframes `neural-pulse`, `cursor-glow`، utility `.glass`. الإبقاء على tokens القديمة كـ aliases.
2. مكوّنات جديدة تحت `src/components/brain/`:
   - `InteractiveBrain.tsx` (Canvas + hooks)
   - `BrainStateContext.tsx`
   - `NeuralBackground.tsx` (خلفية جسيمات خفيفة قابلة لإعادة الاستخدام)
   - `NeuralSkillMap.tsx`
   - `CursorGlow.tsx`
3. `src/lib/neuralAudio.ts` + hook `useNeuralAudio`.
4. Wrapper `src/components/NeuralSessionShell.tsx` يُلفّ الألعاب دون تعديلها.
5. تحديث `Home`, `Progress`, `Header`, `PlayPage`, `ExerciseCard`, `DailyChallengeCard`, `StatsBar`, `ResultCard`, `Button`, `Keypad` بستايل جديد فقط.
6. لا تعديل على `src/games/*/use*.ts`، `src/lib/exercises.ts` (المحتوى)، `src/store/*`، أو مسارات routes.
7. Lazy-load لـ`InteractiveBrain` الكبير عبر `React.lazy` + Suspense fallback ثابت.

## الأداء
- Canvas 2D فقط، `requestAnimationFrame` مع pause خارج viewport ومع تبديل التبويب (`visibilitychange`).
- عدد جسيمات: 60 على Desktop، 25 على Mobile، 0 مع reduced-motion.
- No new heavy deps.

## ما لن يتغيّر
- منطق كل الألعاب العشرة.
- بنية المسارات وTanStack Router.
- Zustand stores والبيانات المحفوظة.
- SEO/meta.
- محتوى `exercises.ts` النصي.

## المخرجات المتوقعة بعد التنفيذ
- صفحة رئيسية بعقل نابض تفاعلي وبطاقات زجاجية.
- جلسات تمرين بغلاف عصبي موحّد مع feedback بصري وصوتي اختياري.
- صفحة تقدّم بخريطة مهارات عصبية + رسوم بيانية داكنة.
- تجربة سلسة على الموبايل والديسكتوب، تحترم reduced-motion.
