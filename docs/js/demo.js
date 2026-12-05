alert("ملف الديمو اشتغل");
(function(){
  const demo = [
    {id:1, title:"ورشة أساسيات البرمجة", description:"تعلم أساسيات البرمجة من الصفر بطريقة عملية وممتعة.", date:"2026-12-10T17:00:00", location:"القاهرة", category:"تقنية", price:0, capacity:50, image:"https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800&q=80"},
    {id:2, title:"يوم رياضي للعائلات", description:"أنشطة رياضية وترفيهية لكل أفراد الأسرة.", date:"2026-12-12T10:00:00", location:"الجيزة", category:"رياضة", price:50, capacity:100, image:"https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80"},
    {id:3, title:"معرض الفنون التشكيلية", description:"أعمال فنية مميزة لفنانين شباب من كل المحافظات.", date:"2026-12-15T18:00:00", location:"الإسكندرية", category:"فنون", price:30, capacity:80, image:"https://images.unsplash.com/photo-1531058020387-3be344556be6?w=800&q=80"}
  ];
  if(window.api){
    const orig = window.api.getEvents;
    window.api.getEvents = async function(){
      try{
        const r = await orig.apply(this, arguments);
        if(r && r.data && r.data.length) return r;
        if(Array.isArray(r) && r.length) return {success:true, data:r};
      }catch(e){}
      return {success:true, data:[STRIPPED]
    };
  } else {
    alert("مشكلة: api مش موجود");
  }
})();
