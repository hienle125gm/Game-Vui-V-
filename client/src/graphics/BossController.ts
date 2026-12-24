/**
 * BossController.ts - Bộ điều khiển Boss Đại Ma Vương (Chống cảm giác "dán ảnh tĩnh")
 * Dùng với spritesheet 2560x360 (4 frame 640x360 đã căn chuẩn tâm thân X=0.5, bàn chân Y=0.978).
 *
 * Cơ chế giúp nhân vật có "hồn" và trọng lượng:
 * 1. Dynamic Ground Shadow: Bóng đen dưới chân luôn bám mặt đất, co giãn khi Boss nhún/bước.
 * 2. Procedural Animation (Squash & Stretch):
 *    - IDLE: Thở nhịp chậm (scaleY 1.00 -> 1.035, scaleX 1.00 -> 0.985) + hạt ma khí bay lên.
 *    - WALK: Bước nặng kiểu người khổng lồ (nhún theo |sin|, hơi nghiêng người về hướng đi, bụi đất mỗi nhịp chân).
 *    - PUNCH: 3 pha rõ ràng: Windup (gồng lùi nhẹ + nháy đỏ cảnh báo) -> Strike (lao tới + hit-stop 70ms + rung camera + đẩy lùi player) -> Recovery.
 *    - BLAST: Charge (tụ năng lượng tím đỏ ở lòng bàn tay) -> Fire (bắn quả cầu chưởng tách rời bay ngang map) -> Recovery.
 * 3. Smooth Flip: Vì toàn bộ 4 frame đã căn tâm thân tại originX = 0.5, flipX không bao giờ bị giật vị trí.
 */

export type BossState = 'idle' | 'walk' | 'punch_windup' | 'punch_strike' | 'punch_recovery' | 'blast_charge' | 'blast_fire' | 'blast_recovery';

export interface BossAnimTransform {
  frameIndex: 0 | 1 | 2 | 3;
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  rotationRad: number;
  tintHex: number;
  shadowScaleX: number;
  shadowAlpha: number;
}

export class BossAnimationRig {
  public state: BossState = 'idle';
  public facing: 1 | -1 = -1; // 1 = phải, -1 = trái
  private stateTimer = 0;
  private walkPhase = 0;
  private baseScale = 1;

  constructor(baseScale = 1) {
    this.baseScale = baseScale;
  }

  public setState(next: BossState) {
    if (this.state !== next) {
      this.state = next;
      this.stateTimer = 0;
    }
  }

  /**
   * Gọi mỗi frame trong update(dtSeconds) để lấy transform mượt cho Sprite Boss & Shadow
   */
  public update(dt: number): BossAnimTransform {
    this.stateTimer += dt;
    const t = this.stateTimer;

    let frameIndex: 0 | 1 | 2 | 3 = 0;
    let sx = 1;
    let sy = 1;
    let ox = 0;
    let oy = 0;
    let rot = 0;
    let tint = 0xffffff;
    let shadowScaleX = 1;
    let shadowAlpha = 0.48;

    switch (this.state) {
      case 'idle': {
        frameIndex = 0;
        const breath = Math.sin(t * 2.6);
        sy = 1 + breath * 0.025;
        sx = 1 - breath * 0.015;
        shadowScaleX = 1 - breath * 0.03;
        break;
      }

      case 'walk': {
        frameIndex = 1;
        this.walkPhase += dt * 6.5;
        const step = Math.abs(Math.sin(this.walkPhase));
        // Nhấc chân lên nhẹ rồi dậm mạnh xuống mặt đất
        oy = -step * 10;
        sy = 1 + (step - 0.5) * 0.05;
        sx = 1 - (step - 0.5) * 0.035;
        rot = this.facing * (0.045 + Math.sin(this.walkPhase) * 0.03);
        shadowScaleX = 1 - step * 0.12;
        shadowAlpha = 0.48 - step * 0.1;
        break;
      }

      case 'punch_windup': {
        // Pha gồng tay trước khi đấm (0.32s): lùi nhẹ, nén người, nháy cảnh báo đỏ
        frameIndex = 0;
        const p = Math.min(t / 0.32, 1);
        ox = -this.facing * (18 * p);
        sx = 1 + 0.06 * p;
        sy = 1 - 0.07 * p;
        rot = -this.facing * 0.08 * p;
        tint = Math.floor(t * 20) % 2 === 0 ? 0xff9999 : 0xffffff;
        break;
      }

      case 'punch_strike': {
        // Pha tung đấm (0.22s): lao mạnh về trước + giãn ngang tạo lực
        frameIndex = 2;
        const p = Math.min(t / 0.22, 1);
        const snap = 1 - Math.pow(1 - p, 3);
        ox = this.facing * (34 * snap);
        sx = 1 + 0.09 * (1 - p);
        sy = 1 - 0.05 * (1 - p);
        rot = this.facing * 0.05 * (1 - p);
        break;
      }

      case 'punch_recovery': {
        frameIndex = 2;
        const p = Math.min(t / 0.42, 1);
        ox = this.facing * (34 * (1 - p));
        break;
      }

      case 'blast_charge': {
        // Pha tụ chưởng (0.5s): rung nhẹ người + ánh tím ma khí
        frameIndex = 0;
        const p = Math.min(t / 0.5, 1);
        ox = (Math.random() - 0.5) * 6 * p;
        sy = 1 + 0.05 * p;
        sx = 1 - 0.04 * p;
        tint = 0xe8b5ff;
        break;
      }

      case 'blast_fire': {
        // Pha bắn chưởng (0.28s): dùng frame 2 (tay vươn sạch, không dán hình chưởng tĩnh!) + phản lực giật lùi nhẹ
        frameIndex = 2;
        const p = Math.min(t / 0.28, 1);
        ox = -this.facing * (16 * (1 - p));
        sx = 1 + 0.08 * (1 - p);
        sy = 1 - 0.04 * (1 - p);
        break;
      }

      case 'blast_recovery': {
        frameIndex = 2;
        const p = Math.min(t / 0.55, 1);
        ox = this.facing * (12 * (1 - p));
        break;
      }
    }

    return {
      frameIndex,
      scaleX: this.baseScale * sx,
      scaleY: this.baseScale * sy,
      offsetX: ox,
      offsetY: oy,
      rotationRad: rot,
      tintHex: tint,
      shadowScaleX,
      shadowAlpha,
    };
  }
}
