const ITEMS_PER_PAGE = 10;
let currentPage = 1;
// LẤY DỮ LIỆU TỪ THƯ MỤC game/games.js
const gamesData = window.GAMES_DATA || (typeof defaultGamesData !== 'undefined' ? defaultGamesData : []);

const filterState = {
    category: "all",
    period: "all",
    status: "all",
    keyword: ""
};

let activeHeroGame = gamesData[0];
let selectedGame = null;
let selectedSlot = null;
let latestBookingRecord = null;
let heroAutoTimer = null;


// KIỂM TRA KHUNG GIỜ THEO THỜI GIAN THỰC
function getTodayStr() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getSlotRealtimeStatus(slot, targetDateStr = getTodayStr()) {
    const now = new Date();
    const todayStr = getTodayStr();
    const remain = slot.max - slot.current;

    if (targetDateStr < todayStr) {
        return { isPast: true, isOngoing: false, isFull: remain <= 0, remain, label: "ĐÃ QUA GIỜ" };
    }

    if (targetDateStr === todayStr && slot.time && slot.time.includes("-")) {
        const parts = slot.time.split("-").map(s => s.trim());
        const [startH, startM] = parts[0].split(":").map(Number);
        const [endH, endM] = parts[1].split(":").map(Number);

        const startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), startH, startM, 0);
        const endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), endH, endM, 0);

        if (now >= endTime) {
            return { isPast: true, isOngoing: false, isFull: remain <= 0, remain, label: "ĐÃ KẾT THÚC" };
        }
        if (now >= startTime && now < endTime) {
            return { isPast: false, isOngoing: true, isFull: remain <= 0, remain, label: "ĐANG DIỄN RA" };
        }
    }

    return {
        isPast: false,
        isOngoing: false,
        isFull: remain <= 0,
        remain,
        label: remain <= 0 ? "ĐÃ ĐẦY" : (remain <= 2 ? "SẮP ĐỦ SLOT" : "ĐANG NHẬN SLOT")
    };
}

function getNextActiveSlot(game, targetDateStr = getTodayStr()) {
    if (!game || !game.slots || game.slots.length === 0) return null;
    const active = game.slots.find(s => !getSlotRealtimeStatus(s, targetDateStr).isPast);
    return active || game.slots[0];
}

// QUẢN LÝ TRẠNG THÁI TÀI KHOẢN (localStorage)
function getCurrentUser() {
    return JSON.parse(localStorage.getItem("gameSlotCurrentUser") || "null");
}

function setCurrentUser(userObj) {
    if (userObj) {
        localStorage.setItem("gameSlotCurrentUser", JSON.stringify(userObj));
    } else {
        localStorage.removeItem("gameSlotCurrentUser");
    }
    renderAuthHeader();
}

function getRegisteredAccounts() {
    return JSON.parse(localStorage.getItem("gameSlotAccounts") || "[]");
}

// RENDER TRẠNG THÁI ĐÃ ĐĂNG KÝ / CHƯA ĐĂNG KÝ TRÊN HEADER
function renderAuthHeader() {
    const slot = document.getElementById("authHeaderSlot");
    if (!slot) return;
    const user = getCurrentUser();

    if (!user) {
        // TRẠNG THÁI CHƯA ĐĂNG NHẬP / CHƯA ĐĂNG KÝ
        slot.innerHTML = `
            <button class="guest-login-btn" id="openAuthModalBtn" title="Đăng nhập hoặc Đăng ký tài khoản">
                <i class="fas fa-sign-in-alt"></i>
                <span>Đăng nhập</span>
            </button>
        `;
        document.getElementById("openAuthModalBtn").onclick = () => openAuthModal("register");
    } else {
        // TRẠNG THÁI ĐÃ ĐĂNG NHẬP
        const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.displayName)}`;
        slot.innerHTML = `
            <div class="user-menu-wrap">
                <div class="user-avatar-trigger" id="userAvatarTrigger">
                    <img src="${avatarUrl}" alt="${user.displayName}">
                    <span>${user.displayName}</span>
                </div>
                <div class="user-dropdown" id="userDropdown">
                    <div class="dropdown-header">
                        <div class="dropdown-rank">
                            <span><i class="fas fa-crown"></i> ${user.rank || "Thành viên"}</span>
                            <span class="dropdown-badge">Đã xác thực</span>
                        </div>
                        <div class="dropdown-points">${user.points || 100} Điểm Slot</div>
                    </div>
                    <a href="profile/profie.html" class="dropdown-item"><i class="fas fa-user-circle"></i> Hồ sơ cá nhân</a>
                    <button class="dropdown-item logout" id="logoutBtn"><i class="fas fa-sign-out-alt"></i> Đăng xuất</button>
                </div>
            </div>
        `;

        document.getElementById("userAvatarTrigger").onclick = () => {
            document.getElementById("userDropdown").classList.toggle("show");
        };

        document.getElementById("logoutBtn").onclick = () => {
            setCurrentUser(null);
            showToast("Đã đăng xuất khỏi tài khoản.");
        };
    }
}


// LƯU & KHÔI PHỤC VỊ TRÍ CHÍNH XÁC (TRANG PHÂN TRANG, BỘ LỌC, VỊ TRÍ CUỘN)
const HOME_STATE_KEY = "gameSlotHomeViewState";

function saveHomeViewState() {
    const state = {
        page: currentPage,
        category: filterState.category,
        period: filterState.period,
        status: filterState.status,
        keyword: filterState.keyword,
        scrollY: window.scrollY
    };
    sessionStorage.setItem(HOME_STATE_KEY, JSON.stringify(state));
}

function openGameDetailWithState(gameId) {
    saveHomeViewState();
    window.location.href = `game/game.html?id=${gameId}`;
}

function restoreHomeViewState() {
    const hashMatch = window.location.hash.match(/page=(\d+)/);
    const raw = sessionStorage.getItem(HOME_STATE_KEY);
    let saved = null;
    if (raw) {
        try { saved = JSON.parse(raw); } catch (e) {}
    }

    if (saved) {
        filterState.category = saved.category || "all";
        filterState.period = saved.period || "all";
        filterState.status = saved.status || "all";
        filterState.keyword = saved.keyword || "";
        const searchInp = document.getElementById("searchInput");
        const clearBtn = document.getElementById("clearSearchBtn");
        if (searchInp && filterState.keyword) {
            searchInp.value = filterState.keyword;
            if (clearBtn) clearBtn.classList.add("show");
        }
        currentPage = hashMatch ? parseInt(hashMatch[1], 10) : (saved.page || 1);
        applyAllFilters(false);

        if (typeof saved.scrollY === "number" && saved.scrollY > 0) {
            requestAnimationFrame(() => {
                setTimeout(() => {
                    window.scrollTo({ top: saved.scrollY, behavior: "instant" });
                }, 40);
            });
        }
        sessionStorage.removeItem(HOME_STATE_KEY);
    } else if (hashMatch) {
        currentPage = parseInt(hashMatch[1], 10) || 1;
        applyAllFilters(false);
    } else {
        applyAllFilters(true);
    }
}

window.addEventListener("pagehide", saveHomeViewState);
window.addEventListener("pageshow", (e) => {
    if (e.persisted) restoreHomeViewState();
});

// KHỞI TẠO TRANG
document.addEventListener("DOMContentLoaded", () => {
    const today = getTodayStr();
    const dateInput = document.getElementById("bookingDate");
    if (dateInput) {
        dateInput.value = today;
        dateInput.min = today;
    }

    renderAuthHeader();
    renderHero(activeHeroGame);
    renderHeroThumbs();
    startHeroAutoSlide();
    renderTrending();
    restoreHomeViewState();
    bindSmartHoverPosition();
    renderSidebar("hot");
    updateBadgeCount();
    setupEventListeners();
    setupAuthEvents();
});

function showToast(msg) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<i class="fas fa-info-circle" style="color:var(--accent-gold); margin-right:8px;"></i> ${msg}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
}

// LOGIC MODAL ĐĂNG NHẬP / ĐĂNG KÝ (KHÔNG CẦN EMAIL)
function openAuthModal(defaultTab = "register") {
    switchAuthTab(defaultTab);
    document.getElementById("authModal").classList.add("show");
}

function switchAuthTab(tabName) {
    const titles = { login: "Đăng nhập", register: "Đăng ký", forgot: "Quên mật khẩu" };
    document.getElementById("authModalHeading").textContent = titles[tabName];

    document.querySelectorAll(".auth-tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.authTab === tabName);
    });
    document.querySelectorAll(".auth-form-panel").forEach(panel => {
        panel.classList.remove("active");
    });
    document.getElementById(`${tabName}Form`).classList.add("active");
}

function setupAuthEvents() {
    const authModal = document.getElementById("authModal");
    if (!authModal) return;

    document.getElementById("closeAuthModal").onclick = () => authModal.classList.remove("show");

    document.querySelectorAll(".auth-tab-btn").forEach(btn => {
        btn.onclick = () => switchAuthTab(btn.dataset.authTab);
    });

    // Ẩn/hiện mật khẩu
    document.querySelectorAll(".toggle-pass").forEach(btn => {
        btn.onclick = () => {
            const input = document.getElementById(btn.dataset.target);
            input.type = input.type === "password" ? "text" : "password";
            btn.querySelector("i").classList.toggle("fa-eye-slash");
        };
    });

    // Kiểm tra khớp mật khẩu trực tiếp khi gõ
    const regPass = document.getElementById("regPassword");
    const regConfirm = document.getElementById("regConfirmPassword");
    const regError = document.getElementById("regError");

    regConfirm.addEventListener("input", () => {
        if (regConfirm.value && regConfirm.value !== regPass.value) {
            regConfirm.classList.add("input-error");
            regError.textContent = "Mật khẩu xác nhận không khớp";
        } else {
            regConfirm.classList.remove("input-error");
            regError.textContent = "";
        }
    });

    // XỬ LÝ ĐĂNG KÝ (BỎ EMAIL)
    document.getElementById("registerForm").onsubmit = (e) => {
        e.preventDefault();
        const displayName = document.getElementById("regDisplayName").value.trim();
        const password = regPass.value;
        const confirm = regConfirm.value;
        const refCode = document.getElementById("regRefCode").value.trim();
        const isHuman = document.getElementById("humanCheckbox").checked;

        if (displayName.length < 2) {
            regError.textContent = "Tên hiển thị phải có ít nhất 2 ký tự.";
            return;
        }
        if (password.length < 4) {
            regError.textContent = "Mật khẩu phải từ 4 ký tự trở lên.";
            return;
        }
        if (password !== confirm) {
            regConfirm.classList.add("input-error");
            regError.textContent = "Mật khẩu xác nhận không khớp";
            return;
        }
        if (!isHuman) {
            regError.textContent = "Vui lòng tích vào ô xác minh không phải người máy.";
            return;
        }

        const accounts = getRegisteredAccounts();
        if (accounts.some(acc => acc.displayName.toLowerCase() === displayName.toLowerCase())) {
            regError.textContent = "Tên hiển thị này đã tồn tại, hãy chọn tên khác.";
            return;
        }

        const newUser = {
            displayName,
            handle: "@" + displayName.toLowerCase().replace(/\s+/g, "_"),
            password,
            refCode,
            joinedDate: new Date().toLocaleDateString("vi-VN"),
            rank: refCode ? "Thành viên VIP" : "Tân thủ",
            points: refCode ? 500 : 100
        };

        accounts.push(newUser);
        localStorage.setItem("gameSlotAccounts", JSON.stringify(accounts));
        setCurrentUser(newUser);

        authModal.classList.remove("show");
        showToast(`Đăng ký thành công! Chào mừng ${displayName} đến với GameSlot47.`);
    };

    // XỬ LÝ ĐĂNG NHẬP
    document.getElementById("loginForm").onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById("loginUsername").value.trim();
        const pass = document.getElementById("loginPassword").value;
        const loginErr = document.getElementById("loginError");

        const accounts = getRegisteredAccounts();
        const found = accounts.find(a => a.displayName.toLowerCase() === name.toLowerCase() && a.password === pass);

        if (!found) {
            loginErr.textContent = "Sai tên hiển thị hoặc mật khẩu!";
            return;
        }

        loginErr.textContent = "";
        setCurrentUser(found);
        authModal.classList.remove("show");
        showToast(`Xin chào trở lại, ${found.displayName}!`);
    };

    // XỬ LÝ QUÊN MẬT KHẨU
    document.getElementById("forgotForm").onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById("forgotName").value.trim();
        const newPass = document.getElementById("forgotNewPass").value;
        const msg = document.getElementById("forgotMsg");

        const accounts = getRegisteredAccounts();
        const idx = accounts.findIndex(a => a.displayName.toLowerCase() === name.toLowerCase());
        if (idx === -1) {
            msg.textContent = "Không tìm thấy tài khoản có tên hiển thị này.";
            return;
        }
        accounts[idx].password = newPass;
        localStorage.setItem("gameSlotAccounts", JSON.stringify(accounts));
        msg.style.color = "#10b981";
        msg.textContent = "Đổi mật khẩu thành công! Đang chuyển sang Đăng nhập...";
        setTimeout(() => switchAuthTab("login"), 1200);
    };
}

// Tự động cộng dồn các lịch đang lưu trong localStorage vào sĩ số phòng hiện tại
(function syncBookingsFromStorage() {
    const savedBookings = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    savedBookings.forEach(b => {
        const game = gamesData.find(g => g.id === b.gameId || g.title === b.gameTitle);
        if (game) {
            const slot = game.slots.find(s => s.time === b.time);
            if (slot && slot.current + b.total <= slot.max) {
                slot.current += b.total;
                slot.players.unshift(`${b.name} (+${b.total} slot)`);
            }
        }
    });
})();

// 1. BANNER CHÍNH
function renderHero(game) {
    if (!game) return;
    activeHeroGame = game;
    const hero = document.getElementById("heroSection");
    hero.style.backgroundImage = `url('${game.banner}')`;
    document.getElementById("heroTitle").textContent = game.title;
    document.getElementById("heroRating").textContent = `${game.rating}/10`;
    const nextSlot = getNextActiveSlot(game); const nextRt = getSlotRealtimeStatus(nextSlot); document.getElementById("heroNextSlot").textContent = nextRt.isPast ? `Đã hết ca hôm nay (${nextSlot.time})` : (nextRt.isOngoing ? `Đang diễn ra: ${nextSlot.time}` : `Khung giờ kế: ${nextSlot.time}`);
    document.getElementById("heroDuration").textContent = game.duration;
    document.getElementById("heroDesc").textContent = game.desc;
    document.getElementById("heroRoomCount").textContent = `${game.slots.length} Khung giờ`;

    document.getElementById("heroGenres").innerHTML = game.genres.map(g => `<span>${g}</span>`).join("");
    document.getElementById("heroBookBtn").onclick = () => openGameDetailWithState(game.id);

    document.querySelectorAll(".hero-thumb-item").forEach(el => {
        el.classList.toggle("active", parseInt(el.dataset.id) === game.id);
    });
}

function renderHeroThumbs() {
    const container = document.getElementById("heroThumbs");
    container.innerHTML = gamesData.slice(0, 4).map((g, idx) => `
        <div class="hero-thumb-item ${idx === 0 ? 'active' : ''}" data-id="${g.id}">
            <img src="${g.poster}" alt="${g.title}">
        </div>
    `).join("");

    container.querySelectorAll(".hero-thumb-item").forEach(item => {
        item.addEventListener("click", () => {
            const game = gamesData.find(g => g.id == item.dataset.id);
            renderHero(game);
            resetHeroAutoSlide();
        });
    });
}

function startHeroAutoSlide() {
    heroAutoTimer = setInterval(() => {
        const list = gamesData.slice(0, 4);
        const nextIdx = (list.findIndex(g => g.id === activeHeroGame.id) + 1) % list.length;
        renderHero(list[nextIdx]);
    }, 6500);
}

function resetHeroAutoSlide() {
    clearInterval(heroAutoTimer);
    startHeroAutoSlide();
}

// 2. TOP 01 - 06
function renderTrending() {
    const list = document.getElementById("trendingList");
    list.innerHTML = gamesData.slice(0, 6).map((g, i) => `
        <div class="trending-card" onclick="openGameDetailWithState(${g.id})">
            <span class="rank-number">0${i + 1}</span>
            <img src="${g.poster}" alt="${g.title}">
            <div class="vertical-title">${g.title}</div>
        </div>
    `).join("");
}

// 3. LỌC TỔNG HỢP & RENDER CARD
function applyAllFilters(resetPage = true) {
    if (resetPage) currentPage = 1;

    const grid = document.getElementById("gameGrid");
    const infoBar = document.getElementById("filterResultInfo");
    const paginationWrap = document.getElementById("paginationWrapper");

    const filtered = gamesData.filter(game => {
        const matchCat = filterState.category === "all" || game.category === filterState.category;
        const kw = filterState.keyword.trim().toLowerCase();
        const matchKw = !kw ||
            game.title.toLowerCase().includes(kw) ||
            game.subTitle.toLowerCase().includes(kw) ||
            game.genres.some(tag => tag.toLowerCase().includes(kw));
        const matchPeriod = filterState.period === "all" ||
            game.slots.some(s => s.period === filterState.period);
        const matchStatus = filterState.status === "all" ||
            (filterState.status === "available" && game.slots.some(s => !getSlotRealtimeStatus(s).isPast && s.current < s.max)) ||
            (filterState.status === "almost" && game.slots.some(s => !getSlotRealtimeStatus(s).isPast && (s.max - s.current) > 0 && (s.max - s.current) <= 2));

        return matchCat && matchKw && matchPeriod && matchStatus;
    });

    document.querySelectorAll("#filterTabs .tab-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === filterState.category);
    });
    document.getElementById("timePeriodFilter").value = filterState.period;
    document.getElementById("slotStatusFilter").value = filterState.status;

    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    if (currentPage > totalPages) currentPage = Math.max(1, totalPages);

    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, totalItems);
    const paginatedGames = filtered.slice(startIdx, endIdx);

    infoBar.textContent = totalItems > 0
        ? `Hiển thị ${startIdx + 1}–${endIdx} trong ${totalItems} trò chơi phù hợp`
        : `Hiển thị 0 trò chơi phù hợp`;

    if (totalItems === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align:center; padding: 40px 20px; background: var(--bg-card); border-radius: 10px;">
                <p style="color: var(--text-muted);">Không tìm thấy trò chơi nào khớp với điều kiện lọc.</p>
                <button class="btn-primary" style="margin-top: 14px;" onclick="resetFilters()">Xóa bộ lọc</button>
            </div>
        `;
        if (paginationWrap) paginationWrap.innerHTML = "";
        return;
    }

    grid.innerHTML = paginatedGames.map(g => {
        const periodSlots = filterState.period !== "all"
            ? g.slots.filter(s => s.period === filterState.period)
            : g.slots;
        const activePeriodSlot = periodSlots.find(s => !getSlotRealtimeStatus(s).isPast);
        const displaySlot = activePeriodSlot || periodSlots[0] || g.slots[0];

        const rt = getSlotRealtimeStatus(displaySlot);
        const remain = rt.remain;
        const statusClass = rt.isPast ? "status-closed" : (remain <= 2 ? "status-almost" : "status-open");
        const statusText = rt.label;

        const slotsSummaryHtml = g.slots.map(s => {
            const sRt = getSlotRealtimeStatus(s);
            const stateStr = sRt.isPast ? 'Đã qua giờ' : (sRt.isOngoing ? 'Đang diễn ra' : (sRt.remain > 0 ? `trống ${sRt.remain}` : 'Full'));
            return `<div style="${sRt.isPast ? 'opacity:0.55;' : ''}">• <b>${s.time}</b>: ${s.current}/${s.max} người (${stateStr})</div>`;
        }).join("");

        return `
        <div class="game-card" onclick="openGameDetailWithState(${g.id})">
            <div class="card-poster">
                <img src="${g.poster}" alt="${g.title}">
                <span class="status-tag ${statusClass}">${statusText}</span>
                <span class="slot-badge">${displaySlot.current}/${displaySlot.max}</span>
                <div class="card-bottom-tags">
                    <span class="mini-tag tag-orange">${displaySlot.time.split(" - ")[0]}</span>
                    <span class="mini-tag tag-blue">${rt.isPast ? 'Hết giờ hôm nay' : (remain > 0 ? `Còn ${remain} chỗ` : 'Hết chỗ')}</span>
                </div>
            </div>
            <div class="card-info">
                <div class="card-title">${g.title}</div>
                <div class="card-sub">${g.duration} • ${g.genres[0]}</div>
            </div>

            <div class="hover-info-card">
                <div class="hover-title">${g.title}</div>
                <div class="hover-meta-row">
                    <strong>Tên phụ:</strong>
                    <span class="sub-val">${g.subTitle}</span>
                </div>
                <div class="hover-meta-row">
                    <strong>Thời lượng & Khung giờ:</strong>
                    <span>${g.duration}</span>
                    <div style="margin-top:3px; font-size:11px; color:#f59e0b;">${slotsSummaryHtml}</div>
                </div>
                <p class="hover-desc">${g.desc}</p>
                <div class="hover-meta-row">
                    <strong>Thể loại:</strong>
                    <div class="hover-tags">
                        ${g.genres.map(tag => `<span class="hover-genre-pill">${tag}</span>`).join("")}
                    </div>
                </div>
            </div>
        </div>
        `;
    }).join("");

    renderPagination(totalPages, startIdx + 1, endIdx, totalItems);
    if (typeof bindSmartHoverPosition === "function") bindSmartHoverPosition();
}

function renderPagination(totalPages, startNum, endNum, totalItems) {
    const wrap = document.getElementById("paginationWrapper");
    if (!wrap) return;

    if (totalPages <= 1) {
        wrap.innerHTML = `<div class="pagination-summary">Hiển thị ${startNum}–${endNum} trong ${totalItems} kết quả</div>`;
        return;
    }

    let pagesHtml = "";
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
            pagesHtml += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
        } else if (i === currentPage - 2 || i === currentPage + 2) {
            pagesHtml += `<span class="page-dots">...</span>`;
        }
    }

    wrap.innerHTML = `
        <div class="pagination-controls">
            <button class="page-btn nav-arrow" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(1)" title="Trang đầu">
                <i class="fas fa-step-backward"></i>
            </button>
            <button class="page-btn nav-arrow" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})" title="Trang trước">
                <i class="fas fa-chevron-left"></i>
            </button>
            ${pagesHtml}
            <button class="page-btn nav-arrow" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})" title="Trang sau">
                <i class="fas fa-chevron-right"></i>
            </button>
            <button class="page-btn nav-arrow" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${totalPages})" title="Trang cuối">
                <i class="fas fa-step-forward"></i>
            </button>
        </div>
        <div class="pagination-summary">Hiển thị ${startNum}–${endNum} trong ${totalItems} kết quả</div>
    `;
}

window.goToPage = function(page) {
    currentPage = page;
    history.replaceState(null, "", `#page=${page}`);
    applyAllFilters(false);
    saveHomeViewState();
    const gridSection = document.getElementById("gameGridSection");
    if (gridSection) gridSection.scrollIntoView({ behavior: "smooth", block: "start" });
};

window.resetFilters = function() {
    filterState.category = "all";
    filterState.period = "all";
    filterState.status = "all";
    filterState.keyword = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("clearSearchBtn").classList.remove("show");
    applyAllFilters();
};

// 4. SIDEBAR BÊN PHẢI
function renderSidebar(sortType = "hot") {
    const sidebar = document.getElementById("sidebarList");
    let sorted = [...gamesData];

    if (sortType === "almost") {
        sorted.sort((a, b) => (a.slots[0].max - a.slots[0].current) - (b.slots[0].max - b.slots[0].current));
    } else if (sortType === "rating") {
        sorted.sort((a, b) => b.rating - a.rating);
    } else {
        sorted.sort((a, b) => b.slots[0].current - a.slots[0].current);
    }

    sidebar.innerHTML = sorted.slice(0, 5).map((g, idx) => {
        const s = getNextActiveSlot(g);
        const sRt = getSlotRealtimeStatus(s);
        return `
        <div class="sidebar-item" onclick="openGameDetailWithState(${g.id})">
            <span class="sidebar-rank">0${idx + 1}</span>
            <img src="${g.poster}" alt="${g.title}">
            <div class="sidebar-item-info">
                <h4>${g.title}</h4>
                <div class="sidebar-item-meta">
                    <span style="color:#f59e0b;"><i class="fas fa-users"></i> ${s.current}/${s.max} slot</span>
                    <span>• ${sRt.isPast ? "Đã qua giờ" : s.time.split(" - ")[0]}</span>
                </div>
            </div>
        </div>
        `;
    }).join("");
}

// 5. ĐẶT LỊCH 3 BƯỚC
window.openBookingModalById = function(id) {
    const game = gamesData.find(g => g.id === id);
    if (game) openBookingModal(game);
};

function openBookingModal(game, preselectSlot = null) {
    selectedGame = game;
    selectedSlot = preselectSlot;
    document.getElementById("modalGameTitle").textContent = `Đặt lịch: ${game.title}`;
    document.getElementById("toStep2Btn").disabled = !preselectSlot;

    goToStep(1);
    renderTimeSlots(game);
    document.getElementById("bookingModal").classList.add("show");
}

function goToStep(stepNum) {
    document.querySelectorAll(".step-panel").forEach(p => p.classList.remove("active"));
    document.getElementById(`step${stepNum}Panel`).classList.add("active");

    document.querySelectorAll(".stepper .step").forEach(s => {
        const num = parseInt(s.dataset.step);
        s.classList.remove("active", "done");
        if (num === stepNum) s.classList.add("active");
        if (num < stepNum) s.classList.add("done");
    });
}

function renderTimeSlots(game) {
    const grid = document.getElementById("timeSlotsGrid");
    const dateVal = document.getElementById("bookingDate")?.value || getTodayStr();
    grid.innerHTML = game.slots.map(slot => {
        const rt = getSlotRealtimeStatus(slot, dateVal);
        const isDisabled = rt.isPast || rt.isFull;
        const isSelected = !isDisabled && selectedSlot && selectedSlot.id === slot.id;
        return `
        <div class="time-slot-card ${isDisabled ? 'full' : ''} ${isSelected ? 'selected' : ''}" data-slot-id="${slot.id}">
            <span class="slot-time">${slot.time}</span>
            <span class="slot-cap">
                ${rt.isPast ? 'Đã qua khung giờ' : (rt.isFull ? 'Đã đủ slot (Full)' : (rt.isOngoing ? `Đang diễn ra • Trống ${rt.remain}` : `Đã có ${slot.current}/${slot.max} • Trống ${rt.remain}`))}
            </span>
        </div>
        `;
    }).join("");

    grid.querySelectorAll(".time-slot-card:not(.full)").forEach(card => {
        card.addEventListener("click", () => {
            grid.querySelectorAll(".time-slot-card").forEach(c => c.classList.remove("selected"));
            card.classList.add("selected");
            selectedSlot = game.slots.find(s => s.id === card.dataset.slotId);
            document.getElementById("toStep2Btn").disabled = false;
        });
    });
}

function joinRandomAvailableSlot() {
    const availablePairs = [];
    gamesData.forEach(g => {
        g.slots.forEach(s => {
            const rt = getSlotRealtimeStatus(s); if (!rt.isPast && !rt.isFull) availablePairs.push({ game: g, slot: s });
        });
    });
    if (availablePairs.length === 0) {
        showToast("Hiện tất cả các phòng đều đã đầy!");
        return;
    }
    const pick = availablePairs[Math.floor(Math.random() * availablePairs.length)];
    openBookingModal(pick.game, pick.slot);
}

function setupEventListeners() {
    const drawer = document.getElementById("sideDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    const openDrawer = () => { drawer.classList.add("open"); backdrop.classList.add("show"); };
    const closeDrawer = () => { drawer.classList.remove("open"); backdrop.classList.remove("show"); };

    document.getElementById("openDrawerBtn").onclick = openDrawer;
    document.getElementById("closeDrawerBtn").onclick = closeDrawer;
    backdrop.onclick = closeDrawer;
    document.querySelectorAll(".accordion-toggle").forEach(btn => {
        btn.onclick = () => {
            const content = btn.nextElementSibling;
            const arrow = btn.querySelector(".arrow");
            content.classList.toggle("show");
            arrow.classList.toggle("fa-chevron-up");
            arrow.classList.toggle("fa-chevron-down");
        };
    });

    document.querySelectorAll("[data-cat-filter]").forEach(btn => {
        btn.onclick = () => {
            filterState.category = btn.dataset.catFilter;
            applyAllFilters();
            closeDrawer();
            document.getElementById("gameGridSection").scrollIntoView({ behavior: "smooth" });
        };
    });

    document.querySelectorAll("[data-time-filter]").forEach(btn => {
        btn.onclick = () => {
            filterState.period = btn.dataset.timeFilter;
            applyAllFilters();
            closeDrawer();
            document.getElementById("gameGridSection").scrollIntoView({ behavior: "smooth" });
        };
    });

    document.querySelectorAll("[data-drawer-action]").forEach(link => {
        link.onclick = (e) => {
            const action = link.dataset.drawerAction;
            if (action === "reset") {
                e.preventDefault();
                resetFilters();
            } else if (action === "filter-almost") {
                e.preventDefault();
                filterState.status = "almost";
                applyAllFilters();
                document.getElementById("gameGridSection").scrollIntoView({ behavior: "smooth" });
            }
            closeDrawer();
        };
    });

    document.getElementById("drawerRandomBtn").onclick = (e) => {
        e.preventDefault();
        closeDrawer();
        joinRandomAvailableSlot();
    };
    document.getElementById("heroRandomBtn").onclick = joinRandomAvailableSlot;

    document.querySelectorAll("#filterTabs .tab-btn").forEach(btn => {
        btn.onclick = () => {
            filterState.category = btn.dataset.filter;
            applyAllFilters();
        };
    });

    document.getElementById("timePeriodFilter").onchange = (e) => {
        filterState.period = e.target.value;
        applyAllFilters();
    };

    document.getElementById("slotStatusFilter").onchange = (e) => {
        filterState.status = e.target.value;
        applyAllFilters();
    };

    document.getElementById("resetAllFilters").onclick = resetFilters;

    const searchInput = document.getElementById("searchInput");
    const clearBtn = document.getElementById("clearSearchBtn");
    searchInput.addEventListener("input", (e) => {
        filterState.keyword = e.target.value;
        clearBtn.classList.toggle("show", filterState.keyword.length > 0);
        applyAllFilters();
    });
    clearBtn.onclick = () => {
        searchInput.value = "";
        filterState.keyword = "";
        clearBtn.classList.remove("show");
        applyAllFilters();
    };

    document.querySelectorAll("#sidebarSortTabs span").forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll("#sidebarSortTabs span").forEach(t => t.classList.remove("active"));
            tab.classList.add("active");
            renderSidebar(tab.dataset.sort);
        };
    });

    document.getElementById("notifBtn").onclick = () => {
        const pop = document.getElementById("notifPopover");
        pop.classList.toggle("show");
        renderNotifPopover();
    };

    document.getElementById("closeModal").onclick = () => {
        document.getElementById("bookingModal").classList.remove("show");
    };

    document.getElementById("playerCount").addEventListener("input", (e) => {
        const val = parseInt(e.target.value) || 1;
        document.getElementById("maleCount").value = val;
        document.getElementById("femaleCount").value = 0;
        document.getElementById("otherCount").value = 0;
    });

    document.getElementById("toStep2Btn").onclick = () => {
        if (!selectedSlot) return;
        const remain = selectedSlot.max - selectedSlot.current;
        const dateVal = document.getElementById("bookingDate").value;
        const currentUser = getCurrentUser();

        // Tự động điền tên nếu đã đăng nhập
        document.getElementById("playerName").value = currentUser ? currentUser.displayName : "Khách vãng lai";

        document.getElementById("selectedTimeSummary").innerHTML = `
            <strong>Khung giờ đã chọn:</strong> ${selectedSlot.time} | Ngày ${dateVal} <br>
            <strong>Tình trạng hiện tại:</strong> ${selectedSlot.current}/${selectedSlot.max} người (Còn trống <strong>${remain}</strong> slot)
        `;

        const countInput = document.getElementById("playerCount");
        countInput.max = remain;
        countInput.value = 1;
        document.getElementById("maleCount").value = 1;
        document.getElementById("femaleCount").value = 0;
        document.getElementById("otherCount").value = 0;
        document.getElementById("maxSlotHint").textContent = `Tối đa có thể đăng ký: ${remain} slot`;
        document.getElementById("genderError").textContent = "";

        goToStep(2);
    };

    document.getElementById("backToStep1").onclick = () => goToStep(1);

    document.getElementById("confirmBookingBtn").onclick = () => {
        const total = parseInt(document.getElementById("playerCount").value) || 0;
        const male = parseInt(document.getElementById("maleCount").value) || 0;
        const female = parseInt(document.getElementById("femaleCount").value) || 0;
        const other = parseInt(document.getElementById("otherCount").value) || 0;
        const remain = selectedSlot.max - selectedSlot.current;
        const name = document.getElementById("playerName").value.trim() || "Khách vãng lai";
        const note = document.getElementById("playerNote").value.trim();

        const errorEl = document.getElementById("genderError");

        if (total < 1 || total > remain) {
            errorEl.textContent = `Số lượng người tham gia phải từ 1 đến ${remain} slot trống.`;
            return;
        }
        if (male + female + other !== total) {
            errorEl.textContent = `Tổng số Nam (${male}) + Nữ (${female}) + Khác (${other}) phải bằng tổng số người tham gia (${total}).`;
            return;
        }

        selectedSlot.current += total;
        selectedSlot.players.unshift(`${name} (+${total} slot: ${male} Nam, ${female} Nữ${other > 0 ? `, ${other} Khác` : ''})`);

        const currentUser = getCurrentUser();
        latestBookingRecord = {
            id: Date.now(),
            owner: currentUser ? currentUser.displayName : "guest",
            gameId: selectedGame.id,
            gameTitle: selectedGame.title,
            poster: selectedGame.poster,
            date: document.getElementById("bookingDate").value,
            time: selectedSlot.time,
            name,
            total,
            male,
            female,
            other,
            note,
            current: selectedSlot.current,
            max: selectedSlot.max
        };

        saveBookingToStorage(latestBookingRecord);
        renderStep3WaitingRoom();
        applyAllFilters();
        renderSidebar();
        showToast(`Đã giữ thành công ${total} slot trò chơi ${selectedGame.title}!`);
        goToStep(3);
    };

    document.getElementById("simulateJoinBtn").onclick = () => {
        if (selectedSlot.current < selectedSlot.max) {
            selectedSlot.current += 1;
            selectedSlot.players.push("Người chơi mới (+1 slot)");
            renderStep3WaitingRoom();
            applyAllFilters();
            renderSidebar();
        }
    };

    document.getElementById("finishModalBtn").onclick = () => {
        document.getElementById("bookingModal").classList.remove("show");
    };
    document.addEventListener("click", (e) => {
    const userWrap = document.querySelector(".user-menu-wrap");
    const dropdown = document.getElementById("userDropdown");
    if (dropdown && userWrap && !userWrap.contains(e.target)) {
        dropdown.classList.remove("show");
    }

    const notifBtn = document.getElementById("notifBtn");
    const notifPop = document.getElementById("notifPopover");
    if (notifPop && notifBtn && !notifBtn.contains(e.target) && !notifPop.contains(e.target)) {
        notifPop.classList.remove("show");
    }
    });
}

function renderStep3WaitingRoom() {
    const cur = selectedSlot.current;
    const max = selectedSlot.max;
    const remain = max - cur;
    const percent = Math.round((cur / max) * 100);

    const banner = document.getElementById("roomStatusBanner");

    if (remain === 0) {
        banner.classList.add("ready");
        banner.innerHTML = `<i class="fas fa-check-circle"></i> <span>ĐÃ ĐỦ SLOT (${cur}/${max}) - SẴN SÀNG BẮT ĐẦU!</span>`;
        document.getElementById("simulateJoinBtn").disabled = true;
    } else {
        banner.classList.remove("ready");
        banner.innerHTML = `<i class="fas fa-hourglass-half fa-spin"></i> <span>ĐÃ XÁC NHẬN GIỮ CHỖ • ĐANG CHỜ THÊM ${remain} NGƯỜI ĐỂ ĐỦ SLOT</span>`;
        document.getElementById("simulateJoinBtn").disabled = false;
    }

    document.getElementById("slotFractionText").textContent = `${cur} / ${max} người (${percent}%)`;
    document.getElementById("slotProgressBar").style.width = `${percent}%`;

    document.getElementById("finalBookingDetails").innerHTML = `
        <div><strong>Trò chơi:</strong> ${latestBookingRecord.gameTitle}</div>
        <div><strong>Thời gian:</strong> ${latestBookingRecord.time} — Ngày ${latestBookingRecord.date}</div>
        <div><strong>Người đặt:</strong> ${latestBookingRecord.name} (${latestBookingRecord.total} người: ${latestBookingRecord.male} Nam, ${latestBookingRecord.female} Nữ, ${latestBookingRecord.other} Khác)</div>
        ${latestBookingRecord.note ? `<div><strong>Ghi chú:</strong> ${latestBookingRecord.note}</div>` : ""}
    `;

    document.getElementById("participantsList").innerHTML = selectedSlot.players.map((p, idx) => `
        <span class="chip ${idx === 0 ? 'you' : ''}"><i class="fas fa-user"></i> ${p}</span>
    `).join("");
}

function saveBookingToStorage(record) {
    const list = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    list.unshift(record);
    localStorage.setItem("myGameBookings", JSON.stringify(list));
    updateBadgeCount();
}

function updateBadgeCount() {
    const list = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    document.getElementById("bookingBadge").textContent = list.length;
}

function renderNotifPopover() {
    const list = JSON.parse(localStorage.getItem("myGameBookings") || "[]");
    const body = document.getElementById("notifBody");
    if (list.length === 0) {
        body.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:12px;">Chưa có lịch đặt nào.</p>`;
        return;
    }
    body.innerHTML = list.slice(0, 4).map(b => `
        <div class="notif-item">
            <strong style="color:#fff;">${b.gameTitle}</strong>
            <div style="color:#f59e0b; margin-top:2px;">${b.time} (${b.date})</div>
            <div style="color:#9ca3af;">Đã đặt ${b.total} slot • Phòng ${b.current}/${b.max}</div>
        </div>
    `).join("");
}

// TỰ ĐỘNG ĐO KHOẢNG TRỐNG MÀN HÌNH ĐỂ LẬT THẺ HOVER TRÊN / DƯỚI & TRÁI / PHẢI
function bindSmartHoverPosition() {
    document.querySelectorAll(".game-card").forEach(card => {
        card.addEventListener("mouseenter", () => {
            const tooltip = card.querySelector(".hover-info-card");
            if (!tooltip) return;

            // Reset về mặc định trước khi đo
            tooltip.classList.remove("flip-top", "flip-right");

            const cardRect = card.getBoundingClientRect();
            const tooltipHeight = tooltip.offsetHeight || 290;
            const tooltipWidth = tooltip.offsetWidth || 275;

            const spaceBelow = window.innerHeight - cardRect.bottom;
            const spaceAbove = cardRect.top;

            // Nếu khoảng trống bên dưới nhỏ hơn chiều cao thẻ hover và bên trên rộng hơn -> Lật lên trên
            if (spaceBelow < tooltipHeight + 16 && spaceAbove > spaceBelow) {
                tooltip.classList.add("flip-top");
            }

            // Nếu thẻ hover bị tràn khỏi cạnh phải cửa sổ -> Căn lề phải
            if (cardRect.left + tooltipWidth > window.innerWidth - 16) {
                tooltip.classList.add("flip-right");
            }
        });
    });
}

// Tự động làm mới trạng thái khung giờ mỗi 30 giây theo đồng hồ thực
setInterval(() => {
    if (typeof activeHeroGame !== "undefined" && activeHeroGame) renderHero(activeHeroGame);
    if (typeof applyAllFilters === "function") applyAllFilters(false);
    if (typeof renderSidebar === "function") renderSidebar();
}, 30000);
