# Võ Hiệp Online – 2D Online Multiplayer RPG

Tựa game **2D Online Multiplayer RPG – PvE** phong cách võ hiệp cổ điển, xây dựng bằng **Phaser 3 + TypeScript + Vite** (Frontend) và **Node.js + Express + Socket.IO** (Backend).

## Tính năng chính
- **3 Trường phái nhân vật**:
  - **Thiết Quyền** (HP 150, Tốc độ 150): `J` Thiết Sơn Quyền (20 ST, 0.6s) • `K` Liệt Địa Chưởng (35 ST, 3s)
  - **Phong Ảnh** (HP 110, Tốc độ 190): `J` Ảnh Phong Quyền (15 ST, 0.35s) • `K` Thanh Phong Kiếm Khí (28 ST, 2s)
  - **Hỏa Linh** (HP 100, Tốc độ 145): `J` Hỏa Quyền (12 ST, 0.5s) • `K` Hỏa Long Chưởng (45 ST, 4s)
- **Bản đồ Rừng Linh Thú (2D side-scrolling)** với 15 quái vật NPC:
  - **6 Slime** (HP 60, ST 5, EXP 10, Vàng 2)
  - **5 Sói Rừng** (HP 120, ST 12, EXP 25, Vàng 5)
  - **4 Ma Thú** (HP 300, ST 20, EXP 60, Vàng 15)
- **Server-Authoritative (Chống gian lận)**: Mọi sát thương, hồi chiêu, AI quái, EXP/Vàng, lên cấp và bộ đếm hồi sinh 5 giây đều do Server quản lý.
- **Multiplayer thời gian thực**: Nhiều người chơi cùng vào Rừng Linh Thú, nhìn thấy nhau di chuyển, tung chiêu, săn quái chung và chat Thế Giới.

## Điều khiển
| Phím | Chức năng |
| --- | --- |
| `A` / `D` | Di chuyển trái / phải |
| `Space` | Nhảy |
| `J` | Đấm (cận chiến) |
| `K` | Chưởng (tầm xa) |
| `Enter` | Mở / gửi Chat Thế Giới |
| `ESC` | Mở Menu (đổi trường phái, tắt/bật âm thanh) |

## Hướng dẫn cài đặt và chạy
Mở terminal tại thư mục dự án `vo-hiep-online`:

### 1. Cài đặt thư viện
```bash
npm run install:all
```

### 2. Build và chạy (1 server duy nhất – khuyến nghị)
```bash
npm run build
npm start
```
Sau đó mở trình duyệt tại **http://localhost:3001** (mở 2 tab hoặc 2 cửa sổ trình duyệt để kiểm thử Multiplayer!).

### 3. Hoặc chạy chế độ phát triển (Dev mode – 2 terminal)
- Terminal 1 (Server): `npm run dev:server`
- Terminal 2 (Client): `npm run dev:client` -> mở **http://localhost:5173**
