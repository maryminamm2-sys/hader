window.MOCK_EVENTS = [
    {
        _id: 'demo1',
        title: 'حفل موسيقي تجريبي',
        description: 'ده حدث تجريبي عشان الصفحة تشتغل من غير سيرفر.',
        date: new Date().toISOString(),
        location: 'القاهرة',
        price: 0,
        image: ''
    },
    {
        _id: 'demo2',
        title: 'ورشة رسم للمبتدئين',
        description: 'ورشة لتعلم أساسيات الرسم والتلوين',
        date: new Date().toISOString(),
        location: 'القاهرة',
        price: 50,
        image: ''
    },
    {
        _id: 'demo3',
        title: 'حفلة موسيقى',
        description: 'ليلة موسيقى حية مع فرقة شبابية',
        date: new Date().toISOString(),
        location: 'الإسكندرية',
        price: 100,
        image: ''
    },

];

const _realFetch = window.fetch.bind(window);
window.fetch = async function (url, options) {
    const u = String(url || '');
    if (u.startsWith('/api/events')) {
        if (u === '/api/events' || u.startsWith('/api/events?')) {
            return new Response(JSON.stringify({ events: window.MOCK_EVENTS }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        const id = u.split('/').pop().split('?')[0];
        const found = window.MOCK_EVENTS.find(e => String(e._id) === String(id));
        return new Response(JSON.stringify({ event: found || null }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return _realFetch(url, options);
};