// Static data: the banking services a customer can book (taken from the app UI).

const services = [
  {
    id: 'customer-service',
    nameAr: 'خدمة العملاء وفتح الحسابات',
    nameEn: 'Customer Service & Account Opening',
    descriptionAr: 'فتح حسابات جديدة، إصدار وتجديد الشهادات والودائع، وتحديث البيانات البنكية.',
    averageMinutes: 15,
    isVip: false,
  },
  {
    id: 'teller',
    nameAr: 'الخزينة والعمليات النقدية',
    nameEn: 'Teller & Cash Operations',
    descriptionAr: 'إيداع وسحب مبالغ نقدية، صرف تحويلات مصرفية، الشيكات والعملات الأجنبية.',
    averageMinutes: 10,
    isVip: false,
  },
  {
    id: 'cards',
    nameAr: 'بطاقات الدفع والائتمان',
    nameEn: 'Payment & Credit Cards',
    descriptionAr: 'استلام وتفعيل بطاقات الائتمان والخصم، برامج التقسيط، والقروض الشخصية.',
    averageMinutes: 20,
    isVip: false,
  },
  {
    id: 'platinum',
    nameAr: 'خدمات كبار العملاء - البلاتينم',
    nameEn: 'Platinum (VIP) Services',
    descriptionAr: 'صالة كبار العملاء المميزة، استشارات إدارة الثروات وتعيين مدير علاقات مخصص.',
    averageMinutes: 30,
    isVip: true,
  },
  {
    id: 'sme',
    nameAr: 'تمويل الشركات والمشاريع الصغيرة',
    nameEn: 'Corporate & SME Financing',
    descriptionAr: 'حسابات الشركات، الاعتمادات المستندية، وتمويل المشروعات المتوسطة والصغيرة.',
    averageMinutes: 30,
    isVip: false,
  },
];

module.exports = { services };
