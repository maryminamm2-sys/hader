require('dotenv').config();
const mongoose = require('mongoose');
const Event = require('../models/Event');

function daysFromNow(days, hour = 18) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

const sampleEvents = [
  {
    title: 'ملتقى مطوري الويب العرب 2026',
    description:
      'لقاء تقني تفاعلي يجمع مطوري الويب لمناقشة أحدث تقنيات تطوير الواجهات الخلفية والأمامية، وبناء الأنظمة القابلة للتوسع، بمشاركة نخبة من المهندسين والخبراء مع جلسات نقاشية مفتوحة.',
    date: daysFromNow(7, 18),
    location: 'القاهرة – مركز الإبداع التكنولوجي، المعادي',
    capacity: 60,
  },
  {
    title: 'ورشة عمل: تصميم تجربة المستخدم للواجهات العربية',
    description:
      'ورشة عملية مكثفة تركز على أساسيات تصميم واجهات المستخدم باللغة العربية (RTL)، اختيار الخطوط، التباين اللوني، وبناء تجارب استخدام متجاوبة ومريحة على الهواتف الذكية.',
    date: daysFromNow(14, 17),
    location: 'الرياض – واحة الابتكار، قاعة النخيل',
    capacity: 35,
  },
  {
    title: 'ندوة ريادة الأعمال وبناء المنتجات الرقمية',
    description:
      'ندوة مسائية تستعرض رحلة تحويل الفكرة إلى منتج رقمي ناجح في السوق العربي، من دراسة الاحتياج والتحقق من الفكرة إلى الإطلاق الأولي وإدارة النمو.',
    date: daysFromNow(21, 19),
    location: 'دبي – مجمع الأعمال الرقمي، القاعة الرئيسية',
    capacity: 80,
  },
];

async function seedDatabase() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('خطأ: متغير البيئة MONGODB_URI غير معرف.');
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('تم الاتصال بقاعدة البيانات بنجاح.');

    const existingCount = await Event.countDocuments();
    if (existingCount > 0) {
      console.log(`توجد بالفعل ${existingCount} فعاليات في قاعدة البيانات. لم يتم إضافة بيانات مكررة.`);
    } else {
      await Event.insertMany(sampleEvents);
      console.log('تمت إضافة 3 فعاليات تجريبية بنجاح.');
    }
  } catch (error) {
    console.error('حدث خطأ أثناء تنفيذ البذور (Seed):', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
