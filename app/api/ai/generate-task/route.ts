import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAuthGuardError, requireTeamAdmin } from "@/lib/auth-guards";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const generateTaskSchema = z.object({
  title: z
    .string({ message: "عنوان المهمة مطلوب لتوليد الوصف بالذكاء الاصطناعي." })
    .trim()
    .min(2, "يجب أن يحتوي عنوان المهمة على حرفين على الأقل.")
    .max(200, "عنوان المهمة طويل جداً (الحد الأقصى 200 حرف)."),
  initiative: z.string().trim().max(200).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireTeamAdmin();

    const clientIp = getClientIdentifier(req.headers);
    const rate = checkRateLimit(`ai:generate-task:${auth.userId}:${clientIp}`, {
      limit: 20,
      windowMs: 60 * 60 * 1000, // 20 requests per hour per admin
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "تم تجاوز الحد المسموح لتوليد الأوصاف بالذكاء الاصطناعي. يرجى المحاولة لاحقاً.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const rawBody = await req.json().catch(() => null);
    const parsed = generateTaskSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "البيانات المدخلة غير صالحة.",
        },
        { status: 400 }
      );
    }

    const cleanTitle = parsed.data.title;
    const initiative = parsed.data.initiative;
    const initiativeContext = initiative ? `ضمن مبادرة: "${initiative}"` : "";

    const apiKey = process.env.GEMINI_API_KEY;

    // 1. Try Live Gemini API if key is available
    if (apiKey && apiKey !== "your_gemini_api_key_here") {
      try {
        const prompt = `أنت مساعد ذكي لإدارة الفرق التطوعية في منصة فولنثيوس.
قم بصياغة وصف مهمة تطوعية احترافي، دقيق، ومفصل باللغة العربية الفصحى المعاصرة.

عنوان المهمة: "${cleanTitle}"
${initiativeContext}

يجب أن يحتوي الوصف على الهيكل التالي بدقة وتنسيق واضح:
🎯 **هدف المهمة:** (شرح مركز للغرض والهدف العام للمهمة)
📋 **الخطوات التنفيذية:** (3-5 خطوات واضحة وقابلة للتنفيذ)
📦 **المخرجات المطلوبة:** (ما يجب على المتطوع تسليمه بالضبط)
💡 **إرشادات وتوجيهات:** (ملاحظات مساعدة لضمان جودة الإنجاز)

اكتب الوصف مباشرة دون أي مقدمات أو خاتمة شخصية.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 600,
              },
            }),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const generatedText =
            data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

          if (generatedText) {
            return NextResponse.json({
              success: true,
              description: generatedText,
            });
          }
        }
      } catch (geminiError) {
        console.warn("[Gemini API Fallback to Local AI Engine]", geminiError);
      }
    }

    // 2. Contextual Fallback Engine
    const generatedDescription = buildContextualDescription(cleanTitle, initiative);

    return NextResponse.json({
      success: true,
      description: generatedDescription,
    });
  } catch (error: any) {
    if (isAuthGuardError(error)) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("[generate-task AI API Error]", error);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء توليد الوصف بالذكاء الاصطناعي." },
      { status: 500 }
    );
  }
}

function buildContextualDescription(title: string, initiative?: string): string {
  const t = title.toLowerCase();
  const initPart = initiative ? ` ضمن مبادرة "${initiative}"` : "";

  if (
    t.includes("تصميم") ||
    t.includes("شعار") ||
    t.includes("جرافيك") ||
    t.includes("هوية") ||
    t.includes("design") ||
    t.includes("banner")
  ) {
    return `🎯 **هدف المهمة:**
تصميم وإنتاج مواد بصرية ذات جودة عالية تعكس رسالة الفريق${initPart} وتجذب الجمهور المستهدف عبر المنصات الرقمية.

📋 **الخطوات التنفيذية:**
1. الاطلاع على الهوية البصرية المعتمدة للفريق واستيعاب الرسالة الأساسية.
2. إعداد نماذج أولية للأفكار البصرية واختيار الأنسب منها.
3. تصميم العمل الفني بالأبعاد والدقة المطلوبة وفق مواصفات النشر.
4. مراجعة التوافق اللوني والخطوط لضمان وضوح المحتوى وسهولة قراءته.

📦 **المخرجات المطلوبة:**
- الملفات النهائية عالية الدقة جاهزة للنشر.
- الملف المصدري القابل للتعديل أو رابط التصميم المباشر.

💡 **إرشادات وتوجيهات:**
- الالتزام بنظام الألوان الخاص بالفريق والابتعاد عن التشتت البصري.
- التأكد من وضوح شعار المنظمة في الموضع المناسب.`;
  }

  if (
    t.includes("كتابة") ||
    t.includes("مقال") ||
    t.includes("محتوى") ||
    t.includes("صياغة") ||
    t.includes("content") ||
    t.includes("تدوين")
  ) {
    return `🎯 **هدف المهمة:**
صياغة محتوى كتابي مؤثر وهادف${initPart}، يساهم في إبراز أثر العمل التطوعي ورفع الوعي بالقضية المجتمعية.

📋 **الخطوات التنفيذية:**
1. البحث وجمع المعلومات الموثقة ذات الصلة بموضوع المهمة.
2. كتابة مسودة المحتوى بأسلوب واضح ومباشر يخاطب الفئة المستهدفة.
3. التدقيق اللغوي والإملائي والتأكد من سلامة التراكيب وعلامات الترقيم.
4. إضافة وسوم ذات صلة ودعوة واضحة لاتخاذ إجراء.

📦 **المخرجات المطلوبة:**
- ملف نصي يحتوي على المحتوى النهائي مكتمل العناصر.
- قائمة بالمصادر أو المراجع المعتمدة إن وجدت.

💡 **إرشادات وتوجيهات:**
- اعتماد لغة عربية فصحى معاصرة وسلسة الفهم.
- التركيز على إبراز القيمة الإنسانية والاجتماعية للعمل.`;
  }

  if (
    t.includes("برمج") ||
    t.includes("تطوير") ||
    t.includes("موقع") ||
    t.includes("كود") ||
    t.includes("dev") ||
    t.includes("app")
  ) {
    return `🎯 **هدف المهمة:**
تطوير وتنفيذ الحل التقني المطلوب لدعم منصات الفريق الرقمية${initPart} وضمان استقرار الأداء وسلاسة تجربة المستخدم.

📋 **الخطوات التنفيذية:**
1. دراسة المتطلبات الفنية وقراءة التوثيق التقني ذي الصلة.
2. كتابة شيفرة نظيفة وقابلة للصيانة تلتزم بأفضل الممارسات الهندسية.
3. إجراء الاختبارات الوظيفية للتأكد من خلو التعديلات من الأخطاء والتوافق مع مختلف الشاشات.
4. رفع التعديلات مع ملخص فني واضح للتغييرات المنفذة.

📦 **المخرجات المطلوبة:**
- التعديلات البرمجية مرفوعة على المستودع أو كملف تسليم معتمد.
- ملخص فني موجز يوضح ما تم إنجازه وكيفية الاختبار.

💡 **إرشادات وتوجيهات:**
- التركيز على تجربة المستخدم وسرعة الاستجابة.
- التوثيق الواضح لأي دوال أو إعدادات برمجية مضافة.`;
  }

  if (
    t.includes("ميدان") ||
    t.includes("توزيع") ||
    t.includes("إغاث") ||
    t.includes("لوجست") ||
    t.includes("فعالية") ||
    t.includes("تنظيم")
  ) {
    return `🎯 **هدف المهمة:**
تنفيذ المهام اللوجستية والميدانية بدقة وكفاءة${initPart}، لضمان وصول الدعم للمستفيدين وسير الفعالية بسلاسة تامة.

📋 **الخطوات التنفيذية:**
1. الحضور في الموعد والموقع المحددين والتواصل مع المنسق الميداني.
2. تجهيز المواد والمستلزمات والتأكد من اكتمال القوائم وسجلات الاستلام.
3. توجيه المستفيدين وتقديم الخدمة بروح إيجابية واحترام كامل للجميع.
4. توثيق الملاحظات الميدانية وإبلاغ المسؤول بأي تحديات أو احتياجات فورية.

📦 **المخرجات المطلوبة:**
- تقرير ميداني موجز يوضح عدد الحالات المنجزة أو المهام المنفذة.
- تسليم السجلات والعهد الورقية أو الرقمية لمنسق الفريق.

💡 **إرشادات وتوجيهات:**
- التحلي بالصبر وحسن التعامل وروح العمل الجماعي.
- الالتزام بتعليمات السلامة والبروتوكول المعتمد للفريق.`;
  }

  return `🎯 **هدف المهمة:**
إنجاز متطلبات "${title}"${initPart} بأعلى معايير الجودة والإتقان لدعم أهداف الفريق التشغيلية والتنموية.

📋 **الخطوات التنفيذية:**
1. التنسيق مع قائد المهمة لتحديد الأولويات والتوقيت الزمني للإنجاز.
2. البدء بتنفيذ المرحلة الأولى وجمع المدخلات أو البيانات الضرورية.
3. مراجعة العمل وتدقيقه للتأكد من مطابقته لتوجيهات الفريق والمعايير المعتمدة.
4. تجهيز التقرير النهائي أو المواد المطلوب تسليمها وإرسالها للاعتماد.

📦 **المخرجات المطلوبة:**
- ملف الإنجاز النهائي أو التقرير التوثيقي للمهمة.
- بيان بالساعات الفعلية المستغرقة وأي ملاحظات للتحسين المستقبلي.

💡 **إرشادات وتوجيهات:**
- التواصل الدوري مع الفريق في حال وجود أي استفسارات أو عقبات.
- توثيق الإنجاز لإضافته لجوازك التطوعي فور اعتماد المهمة.`;
}
