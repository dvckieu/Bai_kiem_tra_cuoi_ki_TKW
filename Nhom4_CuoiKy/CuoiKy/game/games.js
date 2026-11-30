function goBackToHomeExact() {
    if (document.referrer && document.referrer.includes("home.html") && window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "../home.html";
    }
}

const fallbackGames = [
    {
        id: 1,
        title: "Ma Sói: Đêm Trăng Máu",
        subTitle: "Werewolf: Blood Moon Edition",
        category: "boardgame",
        rating: 9.8,
        duration: "90 phút / lượt",
        genres: ["Suy luận", "Nhập vai", "Đồng đội"],
        poster: "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=600&q=80",
        banner: "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1400&q=80",
        desc: "Hóa thân thành Dân Làng, Tiên Tri, Bảo Vệ hoặc Sói Đầu Đàn trong ngôi làng bị nguyền rủa. Trò chơi tâm lý kịch tính dành cho nhóm từ 8 đến 12 người với quản trò điều phối chuyên nghiệp.",
        slots: [
            { time: "14:00 - 15:30", period: "afternoon", current: 10, max: 12, players: ["Minh Anh", "Tuấn Kiệt", "Hoàng Nam", "Lan Vy"] },
            { time: "16:00 - 17:30", period: "afternoon", current: 7, max: 12, players: ["Quốc Bảo", "Thảo Nhi"] },
            { time: "19:30 - 21:00", period: "evening", current: 11, max: 12, players: ["Hải Đăng", "Gia Huy", "Khánh Linh"] }
        ]
    }
];

const allGames = (
    (Array.isArray(window.GAMES_DATA) && window.GAMES_DATA.length ? window.GAMES_DATA : null) ||
    (typeof defaultGamesData !== "undefined" && Array.isArray(defaultGamesData) && defaultGamesData.length ? defaultGamesData : null) ||
    (typeof gamesData !== "undefined" && Array.isArray(gamesData) && gamesData.length ? gamesData : null) ||
    fallbackGames
);

const urlParams = new URLSearchParams(window.location.search);
const rawId = urlParams.get("id");
let currentGame = allGames.find(g => String(g.id) === String(rawId)) || allGames[0];

// Đồng bộ lại các slot đã đặt trong localStorage cho đúng trò chơi này
(function syncCurrentGameBookings() {
    const saved = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    saved.forEach(b => {
        if (String(b.gameId) === String(currentGame.id) || b.gameTitle === currentGame.title) {
            const slot = currentGame.slots.find(s => s.time === b.time);
            if (slot && slot.current + (b.total || 0) <= slot.max) {
                slot.current += (b.total || 0);
                if (!slot.players) slot.players = [];
                slot.players.unshift(`${b.name} (+${b.total} slot)`);
            }
        }
    });
})();
let selectedSlotIndex = null;

const categoryLabels = {
    boardgame: "Board Game",
    script: "Kịch Bản Thám Tử",
    esports: "Esports / Phòng Máy",
    party: "Party Game"
};

// Quản lý tài khoản hiện tại đồng bộ với trang chủ
function getActiveCommentUser() {
    const u = JSON.parse(localStorage.getItem("gameSlotCurrentUser") || "null");
    if (u && u.displayName) {
        return {
            name: u.displayName,
            rank: u.rank || "Thành Viên",
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(u.displayName)}`,
            isLoggedIn: true
        };
    }
    return {
        name: "Khách ẩn danh",
        rank: "Khách",
        avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=Player47",
        isLoggedIn: false
    };
}

// Tạo bình luận mẫu riêng biệt theo từng trò chơi (chỉ khởi tạo 1 lần nếu chưa có trong localStorage)
function getGameSeedComments(game) {
    const firstSlotTime = (game.slots && game.slots[0]) ? game.slots[0].time.split(" - ")[0] : "19:30";
    const cat = game.category || "boardgame";
    const seedByCat = {
        boardgame: [
            { id: 101, user: "Toki", rank: "Chiến Thần", createdAt: Date.now() - 86400000 * 5, likes: 6, liked: false, isMine: false, text: `Chơi ${game.title} ở đây quản trò dẫn cực cuốn, không khí căng thẳng tới phút chót!`, replies: [] },
            { id: 102, user: "Ken Phúc", rank: "VIP", createdAt: Date.now() - 86400000 * 2, likes: 3, liked: false, isMine: false, text: `Khung ${firstSlotTime} hôm nay mình đã đặt 2 chỗ rồi, còn ai vào ghép cho đủ bàn ${game.title} không?`, replies: [] }
        ],
        script: [
            { id: 201, user: "Minh Thư", rank: "Thám Tử", createdAt: Date.now() - 86400000 * 4, likes: 8, liked: false, isMine: false, text: `Kịch bản "${game.title}" nhiều cú twist bất ngờ thật sự, đọc manh mối mà nổi da gà.`, replies: [] },
            { id: 202, user: "Hoàng Nam", rank: "Thành Viên", createdAt: Date.now() - 86400000 * 1, likes: 2, liked: false, isMine: false, text: `Nhóm mình đang thiếu 1 người cho ca ${firstSlotTime} ${game.title}, ưu tiên bạn nào thích suy luận nhé!`, replies: [] }
        ],
        esports: [
            { id: 301, user: "Duy Khang", rank: "Cao Thủ", createdAt: Date.now() - 86400000 * 3, likes: 5, liked: false, isMine: false, text: `Dàn máy chiến ${game.title} mượt không tụt FPS, tai nghe cách âm tốt.`, replies: [] },
            { id: 302, user: "nakamura", rank: "Thành Viên", createdAt: Date.now() - 3600000 * 18, likes: 4, liked: false, isMine: false, text: `Có team nào giao hữu ${game.title} lúc ${firstSlotTime} không?`, replies: [] }
        ],
        party: [
            { id: 401, user: "Lan Vy", rank: "VIP", createdAt: Date.now() - 86400000 * 6, likes: 9, liked: false, isMine: false, text: `Cười bể bụng với hội bạn khi chơi ${game.title}, rất hợp để xả stress cuối tuần!`, replies: [] },
            { id: 402, user: "broze", rank: "Tân Binh", createdAt: Date.now() - 3600000 * 10, likes: 1, liked: false, isMine: false, text: `Luật ${game.title} dễ hiểu, mới chơi lần đầu cũng bắt nhịp ngay được.`, replies: [] }
        ]
    };
    return seedByCat[cat] || seedByCat.boardgame;
}

function getCommentsStorageKey() {
    return `gameSlotComments_game_${currentGame.id}`;
}

function loadGameComments() {
    const key = getCommentsStorageKey();
    const raw = localStorage.getItem(key);
    if (raw) {
        try {
            return JSON.parse(raw);
        } catch (e) {}
    }
    const initial = getGameSeedComments(currentGame);
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
}

function saveGameComments(list) {
    localStorage.setItem(getCommentsStorageKey(), JSON.stringify(list));
}

function formatRelativeTime(ts) {
    const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return "Vừa xong";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} phút trước`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} giờ trước`;
    const diffDay = Math.floor(diffHour / 24);
    return `${diffDay} ngày trước`;
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

let activeReplyCommentId = null;


function getTodayLocalStr() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDetailSlotRealtime(slot, dateStr = getTodayLocalStr()) {
    const now = new Date();
    const todayStr = getTodayLocalStr();
    const remain = slot.max - slot.current;

    if (dateStr < todayStr) {
        return { isPast: true, isOngoing: false, isFull: remain <= 0, remain, label: "Đã qua ngày" };
    }
    if (dateStr === todayStr && slot.time && slot.time.includes("-")) {
        const [startPart, endPart] = slot.time.split("-").map(s => s.trim());
        const [sh, sm] = startPart.split(":").map(Number);
        const [eh, em] = endPart.split(":").map(Number);
        const startT = new Date(now.getFullYear(), now.getMonth(), now.getDate(), sh, sm, 0);
        const endT = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh, em, 0);

        if (now >= endT) {
            return { isPast: true, isOngoing: false, isFull: remain <= 0, remain, label: "Đã qua giờ" };
        }
        if (now >= startT && now < endT) {
            return { isPast: false, isOngoing: true, isFull: remain <= 0, remain, label: "Đang diễn ra" };
        }
    }
    return {
        isPast: false,
        isOngoing: false,
        isFull: remain <= 0,
        remain,
        label: remain <= 0 ? "Hết chỗ" : `Còn ${remain} chỗ`
    };
}

function resolveGameAsset(path) {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("../") || path.startsWith("/")) {
        return path;
    }
    return "../" + path;
}

function showToast(msg) {
    const box = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
}

function initGameDetailPage() {
    document.title = `${currentGame.title} - GameSlot47`;
    const catName = categoryLabels[currentGame.category] || "Trò chơi";

    // Breadcrumb
    document.getElementById("bcCategory").textContent = catName;
    document.getElementById("bcTitle").textContent = currentGame.title;

    // Banner & Poster
    document.getElementById("detailHeroBg").style.backgroundImage = `url('${resolveGameAsset(currentGame.banner || currentGame.poster)}')`;
    document.getElementById("detailPoster").src = resolveGameAsset(currentGame.poster);
    document.getElementById("detailRating").innerHTML = `<i class="fas fa-star"></i> ${currentGame.rating || 9.5}`;
    document.getElementById("detailTitle").textContent = currentGame.title;
    document.getElementById("detailSubTitle").textContent = currentGame.subTitle || "";
    document.getElementById("detailAltInfo").textContent = `Tên khác: ${currentGame.subTitle} • Mã phòng #GS-0${currentGame.id}`;

    // Các badge trạng thái giống mẫu
    const totalSlots = currentGame.slots.length;
    const openSlots = currentGame.slots.filter(s => { const rt = getDetailSlotRealtime(s); return !rt.isPast && !rt.isFull; }).length;
    const statusText = openSlots > 0 ? `Đang mở ${openSlots} ca hôm nay` : "Đã hết ca hôm nay (Đặt ngày mai)";
    const statusClass = openSlots > 0 ? "pill-green" : "pill-gold";

    document.getElementById("detailMetaPills").innerHTML = `
        <span class="meta-pill ${statusClass}"><i class="fas fa-dot-circle"></i> ${statusText}</span>
        <span class="meta-pill pill-slate"><i class="fas fa-layer-group"></i> ${catName}</span>
        <span class="meta-pill pill-purple"><i class="far fa-clock"></i> ${currentGame.duration}</span>
        <span class="meta-pill pill-teal"><i class="fas fa-door-open"></i> ${totalSlots} Khung giờ</span>
        <span class="meta-pill pill-teal">2026</span>
    `;

    // Thể loại
    document.getElementById("detailGenrePills").innerHTML = currentGame.genres
        .map(g => `<span class="genre-tag-pill">${g}</span>`)
        .join("");

    // Dãy khung giờ nhanh
    document.getElementById("quickSlotsRow").innerHTML = currentGame.slots.map((s, idx) => {
        const rt = getDetailSlotRealtime(s);
        const disabled = rt.isPast || rt.isFull;
        const tag = rt.isPast ? "Đã qua" : (rt.isOngoing ? "Đang chơi" : `${s.current}/${s.max}`);
        return `
            <button class="quick-slot-chip ${disabled ? 'full' : ''}" ${disabled ? 'disabled' : `onclick="openBookingAtSlot(${idx})"`}>
                <i class="far fa-play-circle"></i> ${s.time.split(" - ")[0]} (${tag})
            </button>
        `;
    }).join("");

    // Tab 1: Tổng quan & Thông số
    document.getElementById("overviewDesc").textContent = currentGame.desc;
    const minMaxPlayers = currentGame.slots[0] ? `Tối đa ${currentGame.slots[0].max} người / phòng` : "4 - 12 người";
    document.getElementById("overviewSpecs").innerHTML = `
        <li><span>Danh mục:</span><span>${catName}</span></li>
        <li><span>Thời lượng trung bình:</span><span>${currentGame.duration}</span></li>
        <li><span>Quy mô phòng:</span><span>${minMaxPlayers}</span></li>
        <li><span>Quản trò (GM):</span><span>Có hỗ trợ hướng dẫn luật</span></li>
        <li><span>Đánh giá người chơi:</span><span style="color: var(--accent-gold);">★ ${currentGame.rating || 9.5} / 10</span></li>
    `;

    // Tab 2: Danh sách khung giờ & phòng chờ
    document.getElementById("detailRoomsGrid").innerHTML = currentGame.slots.map((s, idx) => {
        const rt = getDetailSlotRealtime(s);
        const disabled = rt.isPast || rt.isFull;
        const badgeBg = rt.isPast ? '#475569' : (rt.isFull ? '#ef4444' : (rt.isOngoing ? '#f59e0b' : '#10b981'));
        const badgeColor = (rt.isPast || rt.isFull) ? '#fff' : '#000';
        const badgeText = rt.isPast ? 'ĐÃ QUA GIỜ HÔM NAY' : (rt.isFull ? 'HẾT CHỖ' : (rt.isOngoing ? `ĐANG DIỄN RA • CÒN ${rt.remain}` : `CÒN ${rt.remain} CHỖ`));
        return `
            <div class="room-slot-box" style="${rt.isPast ? 'opacity:0.75;' : ''}">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <strong style="font-size:16px; color:#fff;"><i class="far fa-clock" style="color:var(--accent-gold);"></i> ${s.time}</strong>
                    <span style="font-size:11px; font-weight:700; padding:3px 8px; border-radius:4px; background:${badgeBg}; color:${badgeColor};">
                        ${badgeText}
                    </span>
                </div>
                <div style="font-size:13px; color:var(--text-muted);">
                    Sĩ số hiện tại: <strong style="color:#fff;">${s.current}/${s.max} người</strong>
                </div>
                <div style="font-size:12px; color:#cbd5e1;">
                    Đã tham gia: ${s.players && s.players.length ? s.players.slice(0, 4).join(", ") : "Đang mở phòng"}
                </div>
                <button class="btn-primary" style="width:100%; margin-top:auto;" onclick="openBookingAtSlot(${idx})">
                    ${rt.isPast ? 'Đặt lịch cho ngày mai' : (rt.isFull ? 'Chọn ngày khác' : 'Chọn khung giờ này')}
                </button>
            </div>
        `;
    }).join("");

    // Tab 3: Vai trò / Nhân vật
    const defaultRoles = [
        { name: "Quản Trò (Game Master)", desc: "Điều phối nhịp độ ván đấu, giải đáp luật và giữ bí mật vai trò.", icon: "fa-crown" },
        { name: "Đội Trưởng / Dẫn Dắt", desc: "Phân tích manh mối, tổng hợp thông tin và định hướng chiến thuật nhóm.", icon: "fa-compass" },
        { name: "Trinh Sát / Điều Tra", desc: "Thu thập dữ liệu, quan sát biểu cảm và kiểm chứng lời khai.", icon: "fa-search" },
        { name: "Ẩn Số Bí Mật", desc: "Sở hữu kỹ năng đặc biệt có thể xoay chuyển cục diện ở giai đoạn cuối.", icon: "fa-mask" }
    ];
    document.getElementById("detailRolesGrid").innerHTML = defaultRoles.map(r => `
        <div class="role-card">
            <div class="role-icon"><i class="fas ${r.icon}"></i></div>
            <div>
                <div style="font-size:14px; font-weight:700; color:#fff; margin-bottom:3px;">${r.name}</div>
                <div style="font-size:12px; color:var(--text-muted); line-height:1.4;">${r.desc}</div>
            </div>
        </div>
    `).join("");

    // Tab 5: Thư viện hình ảnh (chỉ hiển thị 1 ảnh poster chính)
    const posterImg = resolveGameAsset(currentGame.poster);
    const images = posterImg ? [posterImg] : [];
    document.getElementById("posterCountLabel").textContent = `POSTER (${images.length})`;
    document.getElementById("galleryAvailableText").textContent = `${images.length} image available`;
    document.getElementById("detailGalleryGrid").innerHTML = images.map(img => `
        <div class="gallery-item" onclick="window.open('${img}', '_blank')">
            <img src="${img}" alt="${currentGame.title}">
        </div>
    `).join("");

    // Sidebar phải: Top 6 trò chơi
    const topList = [...allGames].sort((a, b) => (b.rating || 9) - (a.rating || 9)).slice(0, 6);
    document.getElementById("detailSidebarList").innerHTML = topList.map((g, idx) => `
        <div class="sidebar-item" onclick="window.location.href='game.html?id=${g.id}'">
            <span class="sidebar-rank">0${idx + 1}</span>
            <img src="${resolveGameAsset(g.poster)}" alt="${g.title}">
            <div class="sidebar-item-info">
                <h4>${g.title}</h4>
                <div class="sidebar-item-meta">
                    <span>★ ${g.rating || 9.5}</span>
                    <span>• ${g.duration.split("/")[0]}</span>
                </div>
            </div>
        </div>
    `).join("");

    renderDetailComments();
    bindDetailEvents();
}

function renderDetailComments() {
    const userInfo = getActiveCommentUser();
    const avatarEl = document.getElementById("currentCommentAvatar");
    if (avatarEl) avatarEl.src = userInfo.avatar;

    const inputEl = document.getElementById("newCommentInput");
    if (inputEl) {
        inputEl.placeholder = `Bình luận về "${currentGame.title}" với tư cách ${userInfo.name}...`;
    }

    let comments = loadGameComments();
    const sortBy = document.getElementById("commentSortSelect")?.value || "newest";

    if (sortBy === "popular") {
        comments = [...comments].sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sortBy === "oldest") {
        comments = [...comments].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    } else {
        comments = [...comments].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    const totalReplies = comments.reduce((sum, c) => sum + (c.replies ? c.replies.length : 0), 0);
    document.getElementById("commentCount").textContent = comments.length + totalReplies;

    if (comments.length === 0) {
        document.getElementById("detailCommentsList").innerHTML = `
            <p style="text-align:center; color:var(--text-muted); padding:20px 0; font-size:13px;">
                Chưa có bình luận nào cho trò chơi này. Hãy là người đầu tiên nhận xét!
            </p>
        `;
        return;
    }

    document.getElementById("detailCommentsList").innerHTML = comments.map((c) => {
        const avatarSrc = c.avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(c.user + c.id)}`;
        const repliesHtml = (c.replies && c.replies.length > 0) ? `
            <div class="replies-list">
                ${c.replies.map(r => `
                    <div class="reply-item">
                        <img class="reply-avatar" src="${r.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.user)}`}" alt="${escapeHtml(r.user)}">
                        <div style="flex:1;">
                            <div class="comment-author">
                                <span>${escapeHtml(r.user)}</span>
                                <span class="comment-badge">${escapeHtml(r.rank || "Thành Viên")}</span>
                            </div>
                            <div class="comment-text">${escapeHtml(r.text)}</div>
                            <div class="comment-actions">
                                <span>${formatRelativeTime(r.createdAt)}</span>
                            </div>
                        </div>
                    </div>
                `).join("")}
            </div>
        ` : "";

        const replyBoxHtml = (activeReplyCommentId === c.id) ? `
            <div class="reply-input-box">
                <input type="text" id="replyInput_${c.id}" class="dark-input" placeholder="Phản hồi ${escapeHtml(c.user)}..." onkeydown="if(event.key==='Enter') submitCommentReply(${c.id})">
                <button class="btn-primary" onclick="submitCommentReply(${c.id})">Gửi</button>
                <button class="btn-secondary" onclick="toggleReplyBox(${c.id})">Hủy</button>
            </div>
        ` : "";

        return `
        <div class="comment-item">
            <img class="comment-avatar" src="${avatarSrc}" alt="${escapeHtml(c.user)}">
            <div style="flex:1; min-width:0;">
                <div class="comment-author">
                    <span>${escapeHtml(c.user)}</span>
                    <span class="comment-badge">${escapeHtml(c.rank || "Thành Viên")}</span>
                </div>
                <div class="comment-text">${escapeHtml(c.text)}</div>
                <div class="comment-actions">
                    <span class="${c.liked ? 'liked' : ''}" onclick="toggleCommentLike(${c.id})">
                        <i class="${c.liked ? 'fas' : 'far'} fa-thumbs-up"></i> Thích${c.likes > 0 ? ` (${c.likes})` : ''}
                    </span>
                    <span onclick="toggleReplyBox(${c.id})"><i class="far fa-comment-dots"></i> Phản hồi</span>
                    <span>${formatRelativeTime(c.createdAt)}</span>
                    ${c.isMine ? `<span class="del-btn" onclick="deleteMyComment(${c.id})"><i class="far fa-trash-alt"></i> Xóa</span>` : ''}
                </div>
                ${replyBoxHtml}
                ${repliesHtml}
            </div>
        </div>
        `;
    }).join("");
}

function postDetailComment() {
    const input = document.getElementById("newCommentInput");
    const val = input.value.trim();
    if (!val) return;

    const userInfo = getActiveCommentUser();
    const comments = loadGameComments();
    comments.unshift({
        id: Date.now(),
        user: userInfo.name,
        rank: userInfo.rank,
        avatar: userInfo.avatar,
        createdAt: Date.now(),
        likes: 0,
        liked: false,
        isMine: true,
        text: val,
        replies: []
    });

    saveGameComments(comments);
    input.value = "";
    renderDetailComments();
    showToast(`Đã đăng bình luận cho "${currentGame.title}"!`);
}

function toggleCommentLike(commentId) {
    const comments = loadGameComments();
    const target = comments.find(c => c.id === commentId);
    if (!target) return;
    target.liked = !target.liked;
    target.likes = Math.max(0, (target.likes || 0) + (target.liked ? 1 : -1));
    saveGameComments(comments);
    renderDetailComments();
}

function toggleReplyBox(commentId) {
    activeReplyCommentId = (activeReplyCommentId === commentId) ? null : commentId;
    renderDetailComments();
    if (activeReplyCommentId !== null) {
        const inp = document.getElementById(`replyInput_${commentId}`);
        if (inp) inp.focus();
    }
}

function submitCommentReply(commentId) {
    const inp = document.getElementById(`replyInput_${commentId}`);
    if (!inp) return;
    const val = inp.value.trim();
    if (!val) return;

    const userInfo = getActiveCommentUser();
    const comments = loadGameComments();
    const target = comments.find(c => c.id === commentId);
    if (!target) return;
    if (!target.replies) target.replies = [];

    target.replies.push({
        id: Date.now(),
        user: userInfo.name,
        rank: userInfo.rank,
        avatar: userInfo.avatar,
        createdAt: Date.now(),
        text: val
    });

    activeReplyCommentId = null;
    saveGameComments(comments);
    renderDetailComments();
    showToast("Đã gửi phản hồi!");
}

function deleteMyComment(commentId) {
    const comments = loadGameComments().filter(c => c.id !== commentId);
    saveGameComments(comments);
    renderDetailComments();
    showToast("Đã xóa bình luận.");
}

function bindDetailEvents() {
    // Chuyển tab chi tiết
    document.querySelectorAll("#detailNavTabs .d-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll("#detailNavTabs .d-tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".d-tab-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
        });
    });

    // Nút Đặt lịch ngay
    document.getElementById("btnOpenBookMain").addEventListener("click", () => {
        const firstAvailable = currentGame.slots.findIndex(s => { const rt = getDetailSlotRealtime(s); return !rt.isPast && !rt.isFull; });
        openBookingAtSlot(firstAvailable !== -1 ? firstAvailable : 0);
    });

    // Nút Thêm vào danh sách yêu thích
    const bookmarkBtn = document.getElementById("btnSaveBookmark");
    bookmarkBtn.addEventListener("click", () => {
        bookmarkBtn.classList.toggle("saved");
        const isSaved = bookmarkBtn.classList.contains("saved");
        bookmarkBtn.innerHTML = isSaved
            ? `<i class="fas fa-check"></i> ĐÃ LƯU VÀO DANH SÁCH`
            : `<i class="fas fa-list-ul"></i> THÊM VÀO DANH SÁCH`;
        showToast(isSaved ? `Đã lưu "${currentGame.title}" vào danh sách quan tâm!` : "Đã bỏ lưu trò chơi.");
    });

    // Nút Chia sẻ
    document.getElementById("btnShareGame").addEventListener("click", () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
        }
        showToast("Đã sao chép liên kết phòng chơi để gửi cho bạn bè!");
    });
}

/* =========================================================
   LOGIC MODAL ĐẶT LỊCH 3 BƯỚC
   ========================================================= */
function openBookingAtSlot(slotIdx) {
    selectedSlotIndex = slotIdx;
    document.getElementById("modalGameTitle").textContent = `Đặt Lịch: ${currentGame.title}`;
    const today = getTodayLocalStr();
    const dateInput = document.getElementById("bookingDate");
    dateInput.min = today;

    // Nếu khung giờ được bấm đã qua giờ hôm nay -> tự chuyển sang ngày mai để khách đặt được ngay
    const checkToday = currentGame.slots[slotIdx] ? getDetailSlotRealtime(currentGame.slots[slotIdx], today) : { isPast: false };
    if (!dateInput.value || (dateInput.value === today && checkToday.isPast)) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.value = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    }

    dateInput.onchange = () => {
        renderModalSlots();
    };

    renderModalSlots();
    goDetailStep(1);
    document.getElementById("bookingModal").classList.add("show");
}

function closeDetailModal() {
    document.getElementById("bookingModal").classList.remove("show");
}

function renderModalSlots() {
    const grid = document.getElementById("modalSlotsGrid");
    const dateVal = document.getElementById("bookingDate").value || getTodayLocalStr();

    // Nếu slot đang chọn bị vô hiệu hóa ở ngày này, tự nhảy sang slot hợp lệ đầu tiên
    if (selectedSlotIndex !== null) {
        const curRt = getDetailSlotRealtime(currentGame.slots[selectedSlotIndex], dateVal);
        if (curRt.isPast || curRt.isFull) {
            const nextIdx = currentGame.slots.findIndex(s => {
                const r = getDetailSlotRealtime(s, dateVal);
                return !r.isPast && !r.isFull;
            });
            selectedSlotIndex = nextIdx !== -1 ? nextIdx : null;
        }
    }

    grid.innerHTML = currentGame.slots.map((s, idx) => {
        const rt = getDetailSlotRealtime(s, dateVal);
        const disabled = rt.isPast || rt.isFull;
        const isSel = selectedSlotIndex === idx && !disabled;
        const capText = rt.isPast
            ? 'Đã qua khung giờ'
            : (rt.isFull ? 'Đã đầy' : (rt.isOngoing ? `Đang diễn ra • Trống ${rt.remain}` : `Trống ${rt.remain}/${s.max} chỗ`));
        return `
            <div class="time-slot-card ${disabled ? 'full' : ''} ${isSel ? 'selected' : ''}"
                 onclick="${disabled ? '' : `selectModalSlot(${idx})`}">
                <span class="slot-time">${s.time}</span>
                <span class="slot-cap">${capText}</span>
            </div>
        `;
    }).join("");

    const hasValid = selectedSlotIndex !== null && (() => {
        const r = getDetailSlotRealtime(currentGame.slots[selectedSlotIndex], dateVal);
        return !r.isPast && !r.isFull;
    })();
    document.getElementById("toStep2Btn").disabled = !hasValid;
}

function selectModalSlot(idx) {
    selectedSlotIndex = idx;
    renderModalSlots();
}

function goDetailStep(stepNum) {
    if (stepNum === 2) {
        const slot = currentGame.slots[selectedSlotIndex];
        const remain = slot.max - slot.current;
        document.getElementById("maxAllowedSpan").textContent = remain;
        document.getElementById("slotSummaryBar").innerHTML =
            `Khung giờ đã chọn: <strong>${slot.time}</strong> (Ngày ${document.getElementById("bookingDate").value}) — Còn <strong>${remain} chỗ trống</strong>.`;
        validateDetailGender();
    }

    if (stepNum === 3) {
        const name = document.getElementById("playerName").value.trim();
        const phone = document.getElementById("playerPhone").value.trim();
        if (!name || !phone) {
            document.getElementById("genderErrorMsg").textContent = "Vui lòng nhập đầy đủ Tên đại diện và Số điện thoại.";
            return;
        }
        if (!validateDetailGender()) return;
        renderStep3Preview();
    }

    [1, 2, 3].forEach(n => {
        document.getElementById(`stepPanel${n}`).classList.toggle("active", n === stepNum);
        const ind = document.getElementById(`stepInd${n}`);
        ind.classList.remove("active", "done");
        if (n < stepNum) ind.classList.add("done");
        if (n === stepNum) ind.classList.add("active");
    });
}

function validateDetailGender() {
    const slot = currentGame.slots[selectedSlotIndex];
    const remain = slot.max - slot.current;
    const m = parseInt(document.getElementById("countMale").value) || 0;
    const f = parseInt(document.getElementById("countFemale").value) || 0;
    const o = parseInt(document.getElementById("countOther").value) || 0;
    const total = m + f + o;
    const errEl = document.getElementById("genderErrorMsg");
    const btn = document.getElementById("toStep3Btn");

    if (total <= 0) {
        errEl.textContent = "Số lượng người tham gia tối thiểu là 1.";
        btn.disabled = true;
        return false;
    }
    if (total > remain) {
        errEl.textContent = `Vượt quá số chỗ trống hiện tại (tối đa ${remain} người).`;
        btn.disabled = true;
        return false;
    }
    errEl.textContent = "";
    btn.disabled = false;
    return true;
}

function renderStep3Preview() {
    const slot = currentGame.slots[selectedSlotIndex];
    const m = parseInt(document.getElementById("countMale").value) || 0;
    const f = parseInt(document.getElementById("countFemale").value) || 0;
    const o = parseInt(document.getElementById("countOther").value) || 0;
    const total = m + f + o;
    const afterCount = slot.current + total;
    const remainAfter = slot.max - afterCount;
    const pct = Math.min(100, Math.round((afterCount / slot.max) * 100));

    const banner = document.getElementById("waitingStatusBanner");
    if (remainAfter === 0) {
        banner.className = "status-banner ready";
        banner.innerHTML = `<i class="fas fa-check-circle"></i> PHÒNG ĐÃ ĐỦ NGƯỜI — SẴN SÀNG KHỞI HÀNH!`;
    } else {
        banner.className = "status-banner";
        banner.innerHTML = `<i class="fas fa-hourglass-half"></i> ĐANG CHỜ THÊM ${remainAfter} NGƯỜI ĐỂ ĐỦ PHÒNG`;
    }

    document.getElementById("progressText").textContent = `${afterCount}/${slot.max} người (${pct}%)`;
    document.getElementById("progressBarFill").style.width = `${pct}%`;

    const name = document.getElementById("playerName").value.trim();
    const phone = document.getElementById("playerPhone").value.trim();
    const date = document.getElementById("bookingDate").value;

    document.getElementById("finalBookingSummary").innerHTML = `
        <div>• Trò chơi: <strong>${currentGame.title}</strong></div>
        <div>• Thời gian: <strong>${slot.time} | Ngày ${date}</strong></div>
        <div>• Người đại diện: <strong>${name}</strong> (${phone})</div>
        <div>• Số lượng đăng ký: <strong>${total} slot</strong> (${m} Nam, ${f} Nữ, ${o} Khác)</div>
    `;

    const existingChips = (slot.players || []).map(p => `<span class="chip"><i class="fas fa-user"></i> ${p}</span>`).join("");
    document.getElementById("participantsChips").innerHTML =
        `<span class="chip you"><i class="fas fa-star"></i> ${name} (+${total} slot)</span>` + existingChips;
}

function confirmDetailBooking() {
    const slot = currentGame.slots[selectedSlotIndex];
    const m = parseInt(document.getElementById("countMale").value) || 0;
    const f = parseInt(document.getElementById("countFemale").value) || 0;
    const o = parseInt(document.getElementById("countOther").value) || 0;
    const total = m + f + o;
    const name = document.getElementById("playerName").value.trim();
    const date = document.getElementById("bookingDate").value;

    slot.current += total;
    slot.players.unshift(`${name} (+${total})`);

    const myBookings = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    myBookings.unshift({
        id: Date.now(),
        gameId: currentGame.id,
        gameTitle: currentGame.title,
        date: date,
        time: slot.time,
        name: name,
        male: m,
        female: f,
        other: o,
        total: total,
        current: slot.current,
        max: slot.max
    });
    localStorage.setItem("myGameBookings", JSON.stringify(myBookings));

    closeDetailModal();
    initGameDetailPage();
    showToast(`Đặt thành công ${total} slot cho "${currentGame.title}"!`);
}

document.addEventListener("DOMContentLoaded", initGameDetailPage);