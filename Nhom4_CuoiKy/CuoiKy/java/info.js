// Chuyển trang trong nhóm info mà không tải lại: sidebar đứng yên, chỉ đổi phần nội dung.
// Nếu fetch không chạy (ví dụ mở bằng file://) thì tự chuyển trang như bình thường.
(function () {
    async function go(url, push) {
        try {
            const cur = document.querySelector('.info-main');
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            cur.classList.add('is-fading'); // mờ dần nội dung cũ trong lúc tải trang mới
            const [res] = await Promise.all([
                fetch(url),
                new Promise(function (r) { setTimeout(r, reduce ? 0 : 2000); })
            ]);
            if (!res.ok) throw new Error(res.status);
            const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
            const next = doc.querySelector('.info-main');
            if (!next) throw new Error('no content');
            next.classList.add('is-fading');
            cur.replaceWith(next);
            void next.offsetWidth; // ép trình duyệt vẽ trạng thái mờ trước khi hiện lại
            requestAnimationFrame(function () { next.classList.remove('is-fading'); });
            document.title = doc.title;
            const file = new URL(url, location.href).pathname.split('/').pop();
            document.querySelectorAll('.info-side a.item').forEach(function (a) {
                a.classList.toggle('active', a.getAttribute('href') === file);
            });
            if (push) history.pushState({}, '', url);
            window.scrollTo(0, 0);
        } catch (err) {
            location.href = url;
        }
    }
    document.addEventListener('click', function (e) {
        const a = e.target.closest('.info-side a.item');
        if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        go(a.href, true);
    });
    window.addEventListener('popstate', function () { go(location.href, false); });
})();
