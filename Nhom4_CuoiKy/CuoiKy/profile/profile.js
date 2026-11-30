function goBackToHomeExact() {
    if (document.referrer && document.referrer.includes("home.html") && window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "../home.html";
    }
}

function readProfileArray(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value : [];
    } catch (error) {
        console.warn(`Dữ liệu ${key} không hợp lệ, dùng danh sách rỗng.`, error);
        return [];
    }
}

function readProfileUser() {
    try {
        const value = JSON.parse(localStorage.getItem("gameSlotCurrentUser") || "null");
        return value && typeof value === "object" ? value : null;
    } catch (error) {
        console.warn("Dữ liệu tài khoản không hợp lệ.", error);
        return null;
    }
}

let currentProfileTab = "all";

        const allGamesCatalog = (
            (Array.isArray(window.GAMES_DATA) && window.GAMES_DATA.length ? window.GAMES_DATA : null) ||
            (typeof defaultGamesData !== "undefined" && Array.isArray(defaultGamesData) ? defaultGamesData : null) ||
            (typeof gamesData !== "undefined" && Array.isArray(gamesData) ? gamesData : null) ||
            []
        );

        function resolveAsset(path) {
            if (!path) return "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?auto=format&fit=crop&w=600&q=80";
            if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:") || path.startsWith("../") || path.startsWith("/")) {
                return path;
            }
            return "../" + path;
        }

        function findGameMeta(booking) {
            return allGamesCatalog.find(g => String(g.id) === String(booking.gameId) || g.title === booking.gameTitle) || null;
        }

        function isBookingCompleted(b) {
            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return false;
            if (b.date < todayStr) return true;
            if (b.date === todayStr && b.time && b.time.includes("-")) {
                const endPart = b.time.split("-")[1].trim();
                const [eh, em] = endPart.split(":").map(Number);
                const endT = new Date(now.getFullYear(), now.getMonth(), now.getDate(), eh, em, 0);
                return now >= endT;
            }
            return false;
        }

        function showProfileToast(msg) {
            const box = document.getElementById("toastContainer");
            if (!box) return;
            const el = document.createElement("div");
            el.className = "toast";
            el.textContent = msg;
            box.appendChild(el);
            setTimeout(() => el.remove(), 3000);
        }

        function loadUserHeader() {
            let user = readProfileUser() || {
                displayName: "Nova",
                username: "nova",
                rank: "Tân thủ",
                points: 100,
                phone: ""
            };

            // Ngày tham gia được lưu từ lúc tài khoản được tạo; nếu tài khoản cũ
            // chưa có trường này thì lần mở hồ sơ đầu tiên sẽ ghi nhận ngày hiện tại.
            const rawJoinedDate = user.joinedDate || user.createdAt || user.registrationDate || user.registeredAt;
            let joinedDate;
            if (rawJoinedDate) {
                joinedDate = new Date(rawJoinedDate);
                if (isNaN(joinedDate.getTime())) joinedDate = new Date();
            } else {
                joinedDate = new Date();
                user.joinedDate = joinedDate.toISOString();
                localStorage.setItem("gameSlotCurrentUser", JSON.stringify(user));
            }

            const joinedDateText = `${String(joinedDate.getDate()).padStart(2, "0")}/${String(joinedDate.getMonth() + 1).padStart(2, "0")}/${joinedDate.getFullYear()}`;
            document.getElementById("profileJoinedDate").textContent = `Tham gia: ${joinedDateText}`;

            const bookings = readProfileArray("myGameBookings");
            const totalPoints = (user.points || 100) + bookings.length * 20;

            document.getElementById("profileDisplayName").textContent = user.displayName || "Nova";
            document.getElementById("profileRankLabel").textContent = totalPoints >= 500 ? "VIP" : (totalPoints >= 300 ? "Chiến Thần" : (user.rank || "Tân thủ"));
            document.getElementById("profileUsernameHandle").textContent = `@${(user.username || user.displayName || "nova").toLowerCase().replace(/\s+/g, "")}`;
            document.getElementById("profileAvatarImg").src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.displayName || "Nova")}`;

            document.getElementById("statSlotPoints").textContent = totalPoints;
            document.getElementById("pointsDetailVal").textContent = `${totalPoints} Điểm Slot`;

            // Điền sẵn form cài đặt
            document.getElementById("editDisplayName").value = user.displayName || "";
            document.getElementById("editUsername").value = user.username || "";
            document.getElementById("editPhone").value = user.phone || "";
        }

        function switchProfileTab(tabName) {
            currentProfileTab = tabName;
            document.querySelectorAll("#profileTabsBar .p-tab-btn").forEach(btn => {
                btn.classList.toggle("active", btn.dataset.ptab === tabName);
            });

            document.getElementById("profileListSection").style.display =
                ["all", "upcoming", "completed", "favorites"].includes(tabName) ? "block" : "none";
            document.getElementById("profilePointsSection").style.display = tabName === "points" ? "block" : "none";
            document.getElementById("profileSettingsSection").style.display = tabName === "settings" ? "block" : "none";

            if (["all", "upcoming", "completed", "favorites"].includes(tabName)) {
                renderProfileContent();
            }
        }

        function renderProfileContent() {
            const bookings = readProfileArray("myGameBookings");
            const favorites = readProfileArray("gameSlotFavorites");
            const keyword = (document.getElementById("profileSearchInput").value || "").trim().toLowerCase();

            const completedList = bookings.filter(b => isBookingCompleted(b));
            const upcomingList = bookings.filter(b => !isBookingCompleted(b));

            // Cập nhật số liệu trên 4 thẻ & các tab
            document.getElementById("statTotalBookings").textContent = bookings.length;
            document.getElementById("statCompleted").textContent = completedList.length;
            document.getElementById("statUpcoming").textContent = upcomingList.length;

            document.getElementById("tabLabelAll").textContent = `LỊCH ĐÃ ĐẶT (${bookings.length})`;
            document.getElementById("tabLabelUpcoming").textContent = `SẮP CHƠI (${upcomingList.length})`;
            document.getElementById("tabLabelCompleted").textContent = `HOÀN THÀNH (${completedList.length})`;
            document.getElementById("tabLabelFav").textContent = `YÊU THÍCH (${favorites.length})`;

            const grid = document.getElementById("profileGridContainer");

            if (currentProfileTab === "favorites") {
                const favGames = allGamesCatalog.filter(g => favorites.some(id => String(id) === String(g.id)) && g.title.toLowerCase().includes(keyword));
                document.getElementById("profileShowingText").textContent = `Hiển thị: ${favGames.length} trò chơi yêu thích`;
                if (favGames.length === 0) {
                    grid.innerHTML = `<div style="text-align:center; padding:40px; background:#14161c; border-radius:10px; border:1px solid #232732; color:#9ca3af;">Chưa có trò chơi yêu thích nào.</div>`;
                    return;
                }
                grid.innerHTML = `<div class="booked-poster-grid">` + favGames.map(g => `
                    <div class="booked-card" onclick="window.location.href='../game/game.html?id=${g.id}'">
                        <div class="booked-poster-top">
                            <img src="${resolveAsset(g.poster)}" alt="${g.title}">
                            <span class="booked-slot-badge">★ ${g.rating || 9.5}</span>
                        </div>
                        <div class="booked-card-body">
                            <div class="booked-card-title">${g.title}</div>
                            <div class="booked-card-meta"><span>${g.duration}</span><span>2026</span></div>
                        </div>
                    </div>
                `).join("") + `</div>`;
                return;
            }

            let sourceList = bookings;
            if (currentProfileTab === "upcoming") sourceList = upcomingList;
            if (currentProfileTab === "completed") sourceList = completedList;

            const filtered = sourceList.filter(b => (b.gameTitle || "").toLowerCase().includes(keyword));
            document.getElementById("profileShowingText").textContent = `Hiển thị: ${filtered.length} / ${sourceList.length} lịch đặt`;

            if (filtered.length === 0) {
                grid.innerHTML = `
                    <div style="text-align:center; padding: 48px 20px; background: #14161c; border-radius: 12px; border: 1px solid #232732;">
                        <p style="color: #9ca3af; margin-bottom: 16px; font-size: 14px;">Chưa có lịch đặt nào trong mục này.</p>
                        <a href="../home.html" style="background: #f59e0b; color: #000; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 800; font-size: 13px; display: inline-block;">
                            <i class="fas fa-plus-circle"></i> Khám phá & Đặt lịch ngay
                        </a>
                    </div>
                `;
                return;
            }

            grid.innerHTML = `<div class="booked-poster-grid">` + filtered.map((b, idx) => {
                const gameMeta = findGameMeta(b);
                const posterUrl = resolveAsset(gameMeta ? gameMeta.poster : b.poster);
                const targetGameId = gameMeta ? gameMeta.id : (b.gameId || 1);
                const done = isBookingCompleted(b);
                const remain = (b.max || 12) - (b.current || 1);
                const statusText = done ? "ĐÃ CHƠI" : (remain <= 0 ? "ĐỦ SLOT" : `CÒN ${remain} CHỖ`);
                const statusBg = done ? "#64748b" : (remain <= 0 ? "#10b981" : "#f59e0b");
                const targetId = b.id !== undefined ? b.id : idx;

                return `
                <div class="booked-card">
                    <div class="booked-poster-top" onclick="window.location.href='../game/game.html?id=${targetGameId}'">
                        <img src="${posterUrl}" alt="${b.gameTitle}">
                        <span class="booked-status-pill" style="background:${statusBg}; color:${done ? '#fff' : '#000'};">${statusText}</span>
                        <span class="booked-slot-badge">${b.time ? b.time.split(" - ")[0] : "19:30"} • ${b.total} slot</span>
                    </div>
                    <div class="booked-card-body">
                        <div class="booked-card-title" onclick="window.location.href='../game/game.html?id=${targetGameId}'" title="${b.gameTitle}">
                            ${b.gameTitle}
                        </div>
                        <div class="booked-card-meta">
                            <span>${b.date}</span>
                            <span>${b.current}/${b.max} người</span>
                        </div>
                        <div class="booked-card-sub">
                            Người đặt: ${b.name} (${b.male}N, ${b.female}Nữ)
                        </div>
                        ${!done ? `
                            <button class="btn-cancel-mini" onclick="cancelProfileBooking(${targetId})">
                                <i class="fas fa-trash-alt"></i> Hủy lịch
                            </button>
                        ` : ''}
                    </div>
                </div>
                `;
            }).join("") + `</div>`;
        }

        function cancelProfileBooking(bookingIdOrIndex) {
            if (!confirm("Bạn có chắc chắn muốn hủy lịch đặt này và trả lại slot cho phòng chơi không?")) {
                return;
            }
            const list = readProfileArray("myGameBookings");
            const targetIdx = list.findIndex((item, idx) =>
                item.id !== undefined ? String(item.id) === String(bookingIdOrIndex) : idx === Number(bookingIdOrIndex)
            );
            if (targetIdx !== -1) {
                list.splice(targetIdx, 1);
                localStorage.setItem("myGameBookings", JSON.stringify(list));
                loadUserHeader();
                renderProfileContent();
                showProfileToast("Đã hủy lịch đặt và hoàn trả slot!");
            }
        }

        function saveProfileSettings() {
            const name = document.getElementById("editDisplayName").value.trim();
            const username = document.getElementById("editUsername").value.trim();
            const phone = document.getElementById("editPhone").value.trim();
            if (!name) {
                showProfileToast("Tên hiển thị không được để trống!");
                return;
            }
            const oldUser = readProfileUser() || { rank: "Tân thủ", points: 100 };
            const updated = {
                ...oldUser,
                displayName: name,
                username: username || name.toLowerCase().replace(/\s+/g, ""),
                phone: phone
            };
            localStorage.setItem("gameSlotCurrentUser", JSON.stringify(updated));
            loadUserHeader();
            showProfileToast("Đã cập nhật hồ sơ cá nhân!");
        }

        function handleProfileLogout() {
            localStorage.removeItem("gameSlotCurrentUser");
            window.location.href = "../home.html";
        }

        document.addEventListener("DOMContentLoaded", () => {
            loadUserHeader();
            renderProfileContent();
        });
