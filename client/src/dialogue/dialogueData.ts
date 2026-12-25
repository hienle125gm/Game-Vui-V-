import {
  CLASS_DEFINITIONS,
  MAP_CONFIGS,
  QUEST_DEFINITIONS,
  QuestDefinition,
  SKILL_MAX_LEVEL,
  STORY_CHAPTERS,
} from '@shared/types';
import {
  DialogueContext,
  DialogueNode,
  DialogueTree,
  NpcId,
  NpcProfile,
} from './dialogueTypes';

export const NPC_PROFILES: Record<NpcId, NpcProfile> = {
  quest: {
    id: 'quest',
    name: 'Trưởng Làng',
    title: 'Bậc Trưởng Lão • Làng Linh Thú',
    portrait: '/assets/npc-quest.png',
    personality: 'Điềm tĩnh, uy nghiêm, lo âu cho bá tánh',
    speechStyle: 'Từ tốn, cổ phong, xưng lão phu - tiểu huynh đệ',
    selfPronoun: 'lão phu',
    playerPronoun: 'tiểu huynh đệ',
    themeColor: '#ffd43b',
  },
  shop: {
    id: 'shop',
    name: 'Thợ Rèn Thiết Chùy',
    title: 'Thương Nhân Binh Khí & Giáp Trụ',
    portrait: '/assets/npc-shop.png',
    personality: 'Hoạt bát, hào sảng, khéo léo mời chào',
    speechStyle: 'Sảng khoái, rộn ràng, xưng lão rèn - huynh đài',
    selfPronoun: 'lão rèn',
    playerPronoun: 'huynh đài',
    themeColor: '#ffa94d',
  },
  master: {
    id: 'master',
    name: 'Đại Sư Võ Quán',
    title: 'Tông Sư Truyền Thụ Bí Kíp',
    portrait: '/assets/npc-master.png',
    personality: 'Nghiêm khắc, hào khí võ đạo, trọng thực lực',
    speechStyle: 'Dứt khoát, sâu sắc, xưng bổn sư - đệ tử',
    selfPronoun: 'bổn sư',
    playerPronoun: 'đệ tử',
    themeColor: '#74c0fc',
  },
  tower: {
    id: 'tower',
    name: 'Tháp Chủ Huyền Cơ',
    title: 'Người Giữ Cổng Doanh Trại Thí Luyện',
    portrait: '/assets/doanhtrai/npc_thap_chu.png',
    personality: 'Bí ẩn, lạnh lùng, khó đoán',
    speechStyle: 'Ngắn gọn, thâm sâu, xưng bản tọa - người hữu duyên',
    selfPronoun: 'bản tọa',
    playerPronoun: 'người hữu duyên',
    themeColor: '#da77f2',
  },
};

function getQuestById(id: string | null): QuestDefinition | undefined {
  if (!id) return undefined;
  return QUEST_DEFINITIONS.find((q) => q.id === id);
}

function getMonsterVietnameseName(monsterType: string): string {
  const map: Record<string, string> = {
    slime: 'Slime Rừng',
    soi_rung: 'Sói Rừng',
    ma_thu: 'Ma Thú',
    tinh_linh_may: 'Tinh Linh Mây',
    ho_ly_tieu: 'Hồ Ly Tiểu',
    gau_truc_dao_tac: 'Gấu Trúc Đạo Tặc',
    tho_ngoc: 'Thỏ Ngọc',
    tien_nu_hoa_dao: 'Tiên Nữ Hoa Đào',
    cuu_vi_ho_tien: 'Cửu Vĩ Hồ Tiên',
    lang_ma_u_anh: 'Lang Ma U Ảnh',
    cu_ma_nham_giap: 'Cự Ma Nham Giáp',
    huyet_anh_yeu: 'Huyết Ảnh Yêu',
    ma_ton_van_cot: 'Ma Tôn Vạn Cốt',
    dai_ma_vuong: 'Đại Ma Vương',
  };
  return map[monsterType] || monsterType;
}

// =========================================================================
// 1. TRƯỞNG LÀNG (CỐT TRUYỆN & 14 NHIỆM VỤ CHÍNH TUYẾN)
// =========================================================================
const elderTree: DialogueTree = {
  npcId: 'quest',
  resolveEntry: (ctx) => {
    if (ctx.completedQuestId) return 'turnin_greet';
    if (ctx.activeQuestId) return 'active_greet';
    if (ctx.allQuestsDone) return 'all_done_1';
    if (ctx.nextAvailableQuestId === 'q1_slime') {
      return ctx.memory.flags.met_elder_q1 ? 'q1_return_greet' : 'q1_intro_1';
    }
    return 'next_q_intro_1';
  },
  buildNodes: (ctx) => {
    const nodes: Record<string, DialogueNode> = {};
    const compQ = getQuestById(ctx.completedQuestId);
    const activeQ = getQuestById(ctx.activeQuestId);
    const nextQ = getQuestById(ctx.nextAvailableQuestId);
    const className = CLASS_DEFINITIONS[ctx.player.classId]?.name || 'Võ Giả';

    // --- NHÁNH A: MỞ ĐẦU CỐT TRUYỆN (NV 1 — QUA LẠI GIỮA TRƯỞNG LÀNG & NGƯỜI CHƠI) ---
    nodes.q1_intro_1 = {
      id: 'q1_intro_1',
      speaker: 'npc',
      emotion: 'serious',
      stage: 'mo_dau',
      text: 'Tiểu huynh đệ, dừng bước!',
      nextNodeId: 'q1_intro_2',
      events: [{ type: 'set_flag', flag: 'met_elder_q1' }],
    };
    nodes.q1_intro_2 = {
      id: 'q1_intro_2',
      speaker: 'player',
      emotion: 'neutral',
      stage: 'gap_go',
      text: 'Không biết tiền bối gọi ta có chuyện gì?',
      nextNodeId: 'q1_intro_3',
    };
    nodes.q1_intro_3 = {
      id: 'q1_intro_3',
      speaker: 'npc',
      emotion: 'worried',
      stage: 'gap_go',
      text: `Ngươi là đệ tử phái ${className} vừa từ chân núi trở về phải không?`,
      nextNodeId: 'q1_intro_4',
    };
    nodes.q1_intro_4 = {
      id: 'q1_intro_4',
      speaker: 'player',
      emotion: 'neutral',
      stage: 'gap_go',
      text: 'Đúng vậy, đã xảy ra chuyện gì sao?',
      nextNodeId: 'q1_intro_5',
    };
    nodes.q1_intro_5 = {
      id: 'q1_intro_5',
      speaker: 'npc',
      emotion: 'worried',
      stage: 'phat_hien',
      text: 'Đám yêu thú dưới chân núi gần đây trở nên hung hãn bất thường...',
      nextNodeId: 'q1_intro_6',
    };
    nodes.q1_intro_6 = {
      id: 'q1_intro_6',
      speaker: 'npc',
      emotion: 'serious',
      stage: 'nhiem_vu',
      text: 'Ngay bìa Rừng Linh Thú bên phải làng, bầy Slime đã nhiễm ma khí và tấn công người đi đường. Ngươi có thể giúp lão phu dọn sạch 25 con không?',
      choices: [
        {
          id: 'c_q1_accept',
          label: 'Ta sẽ xuống núi điều tra và dọn sạch bãi Slime.',
          badge: 'Nhận NV 1',
          style: 'quest',
          nextNodeId: 'q1_accepted',
          events: [
            { type: 'accept_quest', questId: 'q1_slime' },
            {
              type: 'chat_lore',
              text: 'Trưởng Làng: “Hãy cẩn trọng! Đừng quên dùng [J], [K] và luyện thêm kỹ năng tại Đại Sư Võ Quán.”',
            },
          ],
        },
        {
          id: 'c_q1_ask',
          label: 'Gần đây đã xảy ra chuyện gì khiến yêu thú nổi loạn?',
          badge: 'Cốt truyện',
          style: 'accent',
          nextNodeId: 'q1_lore_1',
        },
        {
          id: 'c_q1_later',
          label: 'Để ta chuẩn bị thêm rồi quay lại.',
          style: 'secondary',
          nextNodeId: 'q1_prepare',
        },
      ],
    };
    nodes.q1_lore_1 = {
      id: 'q1_lore_1',
      speaker: 'npc',
      emotion: 'worried',
      stage: 'phat_hien',
      text: 'Ba đêm trước, phong ấn cổ dưới Cấm Địa Ma Thú bỗng rung chuyển dữ dội.',
      nextNodeId: 'q1_lore_2',
    };
    nodes.q1_lore_2 = {
      id: 'q1_lore_2',
      speaker: 'npc',
      emotion: 'serious',
      stage: 'phat_hien',
      text: 'Một luồng ma khí đen ngòm tràn lên mặt đất, khiến linh thú từ rừng sâu tới tận Thần Tiên Đảo đều mất lý trí.',
      nextNodeId: 'q1_lore_3',
    };
    nodes.q1_lore_3 = {
      id: 'q1_lore_3',
      speaker: 'player',
      emotion: 'serious',
      stage: 'phat_hien',
      text: 'Thì ra là vậy... Xem ra biến cố lần này không hề nhỏ.',
      nextNodeId: 'q1_intro_6',
    };
    nodes.q1_accepted = {
      id: 'q1_accepted',
      speaker: 'npc',
      emotion: 'proud',
      stage: 'thuc_hien',
      text: 'Tốt lắm! Ra cổng phía Đông sang Rừng Linh Thú, hạ đủ 25 Slime rồi quay về báo cho lão phu!',
      nextNodeId: null,
    };
    nodes.q1_prepare = {
      id: 'q1_prepare',
      speaker: 'npc',
      emotion: 'neutral',
      stage: 'gap_go',
      text: 'Cẩn tắc vô áy náy. Ngươi có thể ghé Thợ Rèn sắm giáp trụ hoặc luyện võ với Đại Sư trước khi xuất phát.',
      nextNodeId: null,
    };

    // Quay lại gặp Trưởng Làng khi chưa nhận NV 1
    nodes.q1_return_greet = {
      id: 'q1_return_greet',
      speaker: 'npc',
      emotion: 'worried',
      stage: 'gap_go',
      text: 'Tiểu huynh đệ quay lại rồi! Ngươi đã chuẩn bị xong để ra Rừng Linh Thú dọn bãi Slime chưa?',
      choices: [
        {
          id: 'c_q1_ret_accept',
          label: 'Ta đã sẵn sàng, giao nhiệm vụ cho ta!',
          badge: 'Nhận NV 1',
          style: 'quest',
          nextNodeId: 'q1_accepted',
          events: [{ type: 'accept_quest', questId: 'q1_slime' }],
        },
        {
          id: 'c_q1_ret_lore',
          label: 'Kể lại cho ta nghe về luồng ma khí kia.',
          style: 'accent',
          nextNodeId: 'q1_lore_1',
        },
        {
          id: 'c_q1_ret_board',
          label: 'Xem toàn bộ Bảng Nhiệm Vụ.',
          style: 'secondary',
          nextNodeId: null,
          events: [{ type: 'open_quest_modal' }],
        },
      ],
    };

    // --- NHÁNH B: TRỞ VỀ BÁO CÁO & TRẢ NHIỆM VỤ (COMPLETED) ---
    if (compQ) {
      const unlockMapName = compQ.unlocksMapId ? MAP_CONFIGS[compQ.unlocksMapId].name : null;
      nodes.turnin_greet = {
        id: 'turnin_greet',
        speaker: 'player',
        emotion: 'happy',
        stage: 'tro_ve',
        text: `Tiền bối! Ta đã hoàn thành [${compQ.title.split(' [')[0]}] rồi!`,
        nextNodeId: 'turnin_reply',
      };
      nodes.turnin_reply = {
        id: 'turnin_reply',
        speaker: 'npc',
        emotion: 'proud',
        stage: 'tro_ve',
        text: compQ.completeDialogue.replace(/^[^:]+:\s*[“"]?/, '').replace(/[”"]$/, ''),
        nextNodeId: 'turnin_offer',
      };
      nodes.turnin_offer = {
        id: 'turnin_offer',
        speaker: 'npc',
        emotion: 'happy',
        stage: 'ket_thuc',
        text: unlockMapName
          ? `Đây là phần thưởng xứng đáng: +${compQ.rewardGold} Vàng và +${compQ.rewardExp} EXP. Đường tới [${unlockMapName}] cũng đã chính thức khai mở!`
          : `Lão phu gửi ngươi +${compQ.rewardGold} Vàng và +${compQ.rewardExp} EXP làm lộ phí hành tẩu.`,
        choices: [
          {
            id: 'c_claim_now',
            label: `Đa tạ tiền bối! Nhận thưởng (+${compQ.rewardGold} Vàng, +${compQ.rewardExp} EXP)`,
            badge: 'Trả NV',
            style: 'quest',
            nextNodeId: 'turnin_done',
            events: [
              { type: 'claim_quest', questId: compQ.id },
              { type: 'chat_lore', text: compQ.completeDialogue },
            ],
          },
          {
            id: 'c_open_board_comp',
            label: 'Mở Bảng Nhiệm Vụ chi tiết.',
            style: 'secondary',
            nextNodeId: null,
            events: [{ type: 'open_quest_modal' }],
          },
        ],
      };
      nodes.turnin_done = {
        id: 'turnin_done',
        speaker: 'npc',
        emotion: 'neutral',
        stage: 'ket_thuc',
        text: 'Hãy nghỉ ngơi chốc lát, rồi nói chuyện với lão phu lần nữa để nhận bước tiếp theo trong hành trình!',
        nextNodeId: null,
      };
    }

    // --- NHÁNH C: ĐANG LÀM NHIỆM VỤ (ACTIVE) ---
    if (activeQ) {
      const st = ctx.player.quests?.[activeQ.id];
      const prog = st?.progress || 0;
      const mobName = getMonsterVietnameseName(activeQ.targetMonster);
      const mapName = MAP_CONFIGS[activeQ.mapId].name;
      nodes.active_greet = {
        id: 'active_greet',
        speaker: 'npc',
        emotion: 'neutral',
        stage: 'thuc_hien',
        text: `Tiểu huynh đệ, việc tại ${mapName} tiến triển tới đâu rồi?`,
        nextNodeId: 'active_player',
      };
      nodes.active_player = {
        id: 'active_player',
        speaker: 'player',
        emotion: 'neutral',
        stage: 'thuc_hien',
        text: `Ta đã hạ được ${prog}/${activeQ.targetCount} ${mobName}. Vẫn đang tiếp tục truy quét.`,
        nextNodeId: 'active_elder_tip',
      };
      nodes.active_elder_tip = {
        id: 'active_elder_tip',
        speaker: 'npc',
        emotion: 'worried',
        stage: 'thuc_hien',
        text: `Còn ${Math.max(0, activeQ.targetCount - prog)} ${mobName} nữa thôi. Nhớ để ý thanh HP và gồng khí [C] khi cạn KI nhé!`,
        choices: [
          {
            id: 'c_active_go',
            label: 'Ta hiểu rồi, ta đi tiếp tục ngay!',
            style: 'primary',
            nextNodeId: null,
          },
          {
            id: 'c_active_advice',
            label: 'Tiền bối có lời khuyên nào cho khu vực này không?',
            style: 'accent',
            nextNodeId: 'active_chapter_advice',
          },
          {
            id: 'c_active_board',
            label: 'Xem Bảng Nhiệm Vụ & Nhật Ký Cốt Truyện.',
            style: 'secondary',
            nextNodeId: null,
            events: [{ type: 'open_quest_modal' }],
          },
        ],
      };
      const ch = STORY_CHAPTERS.find((c) => c.chapter === activeQ.chapter) || STORY_CHAPTERS[0];
      nodes.active_chapter_advice = {
        id: 'active_chapter_advice',
        speaker: 'npc',
        emotion: 'serious',
        stage: 'phat_hien',
        text: ch.elderAdvice.replace(/^[“"]/, '').replace(/[”"]$/, ''),
        nextNodeId: null,
      };
    }

    // --- NHÁNH D: GIAO NHIỆM VỤ TIẾP THEO (NV 2 -> NV 14) ---
    if (nextQ && nextQ.id !== 'q1_slime') {
      const mapName = MAP_CONFIGS[nextQ.mapId].name;
      const mobName = getMonsterVietnameseName(nextQ.targetMonster);
      nodes.next_q_intro_1 = {
        id: 'next_q_intro_1',
        speaker: 'npc',
        emotion: nextQ.chapter >= 3 ? 'serious' : 'worried',
        stage: 'phat_hien',
        text: `Tiểu huynh đệ tới đúng lúc lắm! Tình hình tại [${mapName}] vừa có biến chuyển mới.`,
        nextNodeId: 'next_q_intro_2',
      };
      nodes.next_q_intro_2 = {
        id: 'next_q_intro_2',
        speaker: 'player',
        emotion: 'serious',
        stage: 'gap_go',
        text: 'Xin tiền bối nói rõ, lần này ta cần đối phó với kẻ nào?',
        nextNodeId: 'next_q_intro_3',
      };
      nodes.next_q_intro_3 = {
        id: 'next_q_intro_3',
        speaker: 'npc',
        emotion: 'serious',
        stage: 'nhiem_vu',
        text: nextQ.introDialogue.replace(/^[^:]+:\s*[“"]?/, '').replace(/[”"]$/, ''),
        choices: [
          {
            id: 'c_next_accept',
            label: `Nhận nhiệm vụ: Hạ ${nextQ.targetCount} ${mobName} (+${nextQ.rewardGold} Vàng)`,
            badge: `NV ${nextQ.order}`,
            style: 'quest',
            nextNodeId: 'next_q_accepted',
            events: [
              { type: 'accept_quest', questId: nextQ.id },
              { type: 'chat_lore', text: nextQ.introDialogue },
            ],
          },
          {
            id: 'c_next_story',
            label: 'Mở Nhật Ký Cốt Truyện xem lại hành trình.',
            style: 'accent',
            nextNodeId: null,
            events: [{ type: 'open_story_modal' }],
          },
          {
            id: 'c_next_board',
            label: 'Xem danh sách toàn bộ 14 Nhiệm Vụ.',
            style: 'secondary',
            nextNodeId: null,
            events: [{ type: 'open_quest_modal' }],
          },
          {
            id: 'c_next_later',
            label: 'Để ta chuẩn bị trang bị trước đã.',
            style: 'secondary',
            nextNodeId: 'q1_prepare',
          },
        ],
      };
      nodes.next_q_accepted = {
        id: 'next_q_accepted',
        speaker: 'npc',
        emotion: 'proud',
        stage: 'thuc_hien',
        text: `Lão phu tin ở thực lực phái ${className} của ngươi. Lên đường bình an!`,
        nextNodeId: null,
      };
    }

    // --- NHÁNH E: ĐÃ HOÀN THÀNH TOÀN BỘ 14 NHIỆM VỤ ---
    nodes.all_done_1 = {
      id: 'all_done_1',
      speaker: 'npc',
      emotion: 'proud',
      stage: 'ket_thuc',
      text: `${ctx.player.name}! Ngươi đã tái phong ấn Đại Ma Vương, danh chấn khắp chốn võ lâm!`,
      nextNodeId: 'all_done_2',
    };
    nodes.all_done_2 = {
      id: 'all_done_2',
      speaker: 'player',
      emotion: 'happy',
      stage: 'ket_thuc',
      text: 'Đều nhờ tiền bối chỉ dẫn. Giang hồ giờ đã thái bình trở lại rồi.',
      nextNodeId: 'all_done_3',
    };
    nodes.all_done_3 = {
      id: 'all_done_3',
      speaker: 'npc',
      emotion: 'happy',
      stage: 'ket_thuc',
      text: 'Nhưng võ đạo vô biên — ngươi vẫn có thể cùng đồng đạo chinh phục Doanh Trại Thí Luyện hoặc săn Linh Bảo!',
      choices: [
        {
          id: 'c_done_story',
          label: 'Xem lại Toàn Tập Cốt Truyện [L]',
          style: 'accent',
          nextNodeId: null,
          events: [{ type: 'open_story_modal' }],
        },
        {
          id: 'c_done_board',
          label: 'Xem lại Bảng Nhiệm Vụ',
          style: 'secondary',
          nextNodeId: null,
          events: [{ type: 'open_quest_modal' }],
        },
        {
          id: 'c_done_bye',
          label: 'Đa tạ tiền bối, ta xin cáo từ.',
          style: 'primary',
          nextNodeId: null,
        },
      ],
    };

    return nodes;
  },
};

// =========================================================================
// 2. THỢ RÈN THIẾT CHÙY (CỬA HÀNG TRANG BỊ & TÚI ĐỒ)
// =========================================================================
const shopTree: DialogueTree = {
  npcId: 'shop',
  resolveEntry: (ctx) => ((ctx.memory.visitedNpcs.shop || 0) > 0 ? 'shop_return' : 'shop_first_1'),
  buildNodes: (ctx) => ({
    shop_first_1: {
      id: 'shop_first_1',
      speaker: 'npc',
      emotion: 'excited',
      stage: 'gap_go',
      text: 'Hahahaha! Mời huynh đài dừng chân! Lò rèn của lão rèn vừa ra lò lô thần giáp cực phẩm đấy!',
      nextNodeId: 'shop_first_2',
    },
    shop_first_2: {
      id: 'shop_first_2',
      speaker: 'player',
      emotion: 'neutral',
      stage: 'gap_go',
      text: 'Ở đây có những loại binh khí và giáp trụ nào phù hợp với ta?',
      nextNodeId: 'shop_menu',
    },
    shop_return: {
      id: 'shop_return',
      speaker: 'npc',
      emotion: 'happy',
      stage: 'gap_go',
      text: `Ồ, ${ctx.player.name} lại ghé rồi! Hiện huynh đài đang có ${ctx.player.gold.toLocaleString('vi-VN')} Vàng — muốn lên đời bộ Thần Trang nào không?`,
      nextNodeId: 'shop_menu',
    },
    shop_menu: {
      id: 'shop_menu',
      speaker: 'npc',
      emotion: 'happy',
      stage: 'nhiem_vu',
      text: 'Đủ cả 8 bậc trang bị từ Thanh Phong tới Thần Long Huyền Giáp! Huynh đài muốn xem gì nào?',
      choices: [
        {
          id: 'c_open_shop',
          label: 'Mở sạp hàng cho ta xem trang bị!',
          badge: 'Cửa Hàng',
          style: 'quest',
          nextNodeId: null,
          events: [{ type: 'open_shop_modal', tab: 'shop' }],
        },
        {
          id: 'c_open_bag',
          label: 'Mở Túi Đồ kiểm tra trang bị đang mặc.',
          badge: 'Túi Đồ',
          style: 'primary',
          nextNodeId: null,
          events: [{ type: 'open_shop_modal', tab: 'bag' }],
        },
        {
          id: 'c_shop_lore',
          label: 'Bí quyết chọn bộ trang bị mạnh nhất là gì?',
          style: 'accent',
          nextNodeId: 'shop_lore_1',
        },
        {
          id: 'c_shop_bye',
          label: 'Ta chỉ ghé qua xem lửa lò thôi, hẹn gặp lại!',
          style: 'secondary',
          nextNodeId: null,
        },
      ],
    },
    shop_lore_1: {
      id: 'shop_lore_1',
      speaker: 'npc',
      emotion: 'proud',
      stage: 'phat_hien',
      text: 'Mỗi khi mặc đủ Áo, Quần, Mũ và Vũ Khí bậc cao (Bậc 5–8), hào quang hộ thể quanh người huynh đài sẽ tự khắc bùng sáng!',
      nextNodeId: 'shop_lore_2',
    },
    shop_lore_2: {
      id: 'shop_lore_2',
      speaker: 'player',
      emotion: 'happy',
      stage: 'phat_hien',
      text: 'Nghe hấp dẫn đấy! Để ta xem qua sạp hàng ngay.',
      nextNodeId: 'shop_menu',
    },
  }),
};

// =========================================================================
// 3. ĐẠI SƯ VÕ QUÁN (NÂNG CẤP BÍ KÍP VÕ CÔNG)
// =========================================================================
const masterTree: DialogueTree = {
  npcId: 'master',
  resolveEntry: (ctx) => ((ctx.memory.visitedNpcs.master || 0) > 0 ? 'master_return' : 'master_first_1'),
  buildNodes: (ctx) => {
    const cls = CLASS_DEFINITIONS[ctx.player.classId];
    const pLv = ctx.player.skillLevels?.punch || 1;
    const bLv = ctx.player.skillLevels?.blast || 1;
    const bothMax = pLv >= SKILL_MAX_LEVEL && bLv >= SKILL_MAX_LEVEL;
    return {
      master_first_1: {
        id: 'master_first_1',
        speaker: 'npc',
        emotion: 'stern',
        stage: 'gap_go',
        text: `Đứng vững tấn pháp! Ngươi là đệ tử phái ${cls.name}, căn cơ chưa tệ nhưng chiêu thức vẫn còn non lắm.`,
        nextNodeId: 'master_first_2',
      },
      master_first_2: {
        id: 'master_first_2',
        speaker: 'player',
        emotion: 'neutral',
        stage: 'gap_go',
        text: 'Xin Đại Sư chỉ điểm bí kíp giúp đệ tử đột phá cảnh giới!',
        nextNodeId: 'master_menu',
      },
      master_return: {
        id: 'master_return',
        speaker: 'npc',
        emotion: bothMax ? 'proud' : 'stern',
        stage: 'gap_go',
        text: bothMax
          ? `Khá lắm! Cả [${cls.skills.punch.name}] và [${cls.skills.blast.name}] đều đã đạt Đột Phá MAX Lv.5 rồi!`
          : `Đệ tử quay lại luyện công ư? Hiện [${cls.skills.punch.name}] đang Lv.${pLv}, [${cls.skills.blast.name}] đang Lv.${bLv}.`,
        nextNodeId: 'master_menu',
      },
      master_menu: {
        id: 'master_menu',
        speaker: 'npc',
        emotion: 'stern',
        stage: 'nhiem_vu',
        text: 'Bên cạnh có 5 bù nhìn gỗ — lĩnh hội bí kíp xong nhớ ra thử quyền cước ngay!',
        choices: [
          {
            id: 'c_open_master',
            label: 'Mở Tàng Kinh Các học & nâng cấp Bí Kíp.',
            badge: 'Học Chiêu',
            style: 'quest',
            nextNodeId: null,
            events: [{ type: 'open_master_modal' }],
          },
          {
            id: 'c_master_tip',
            label: `Chỉ giáo cách phối hợp tuyệt kỹ [${cls.skills.tactical.name}] & [${cls.skills.ultimate.name}]`,
            style: 'accent',
            nextNodeId: 'master_tip_1',
          },
          {
            id: 'c_master_bye',
            label: 'Đệ tử xin cáo lui luyện tập.',
            style: 'secondary',
            nextNodeId: null,
          },
        ],
      },
      master_tip_1: {
        id: 'master_tip_1',
        speaker: 'npc',
        emotion: 'serious',
        stage: 'phat_hien',
        text:
          ctx.player.classId === 'phong_anh'
            ? 'Hãy dùng [U] Thuấn Bộ Ảo Ảnh dịch chuyển ra sau lưng làm choáng địch 3 giây, rồi lập tức thả [I] Vạn Kiếm Quy Tông dứt điểm!'
            : ctx.player.classId === 'thiet_quyen'
              ? 'Bật [U] Kim Cang Hộ Thể giảm 50% sát thương trước khi áp sát, sau đó tung [I] Địa Liệt Sư Tử Hống chấn choáng cả đám quái!'
              : 'Dùng [U] Hỏa Liên Bộc Phát đẩy lùi và thiêu đốt kẻ địch xung quanh, rồi gọi [I] Phần Thiên Hỏa Vũ thiêu rụi toàn trường!',
        nextNodeId: 'master_tip_2',
      },
      master_tip_2: {
        id: 'master_tip_2',
        speaker: 'player',
        emotion: 'excited',
        stage: 'phat_hien',
        text: 'Đa tạ Đại Sư truyền thụ! Đệ tử đã thông suốt rồi!',
        nextNodeId: 'master_menu',
      },
    };
  },
};

// =========================================================================
// 4. THÁP CHỦ HUYỀN CƠ (DOANH TRẠI THÍ LUYỆN 4 TẦNG)
// =========================================================================
const towerTree: DialogueTree = {
  npcId: 'tower',
  resolveEntry: (ctx) => ((ctx.memory.visitedNpcs.tower || 0) > 0 ? 'tower_return' : 'tower_first_1'),
  buildNodes: (ctx) => ({
    tower_first_1: {
      id: 'tower_first_1',
      speaker: 'npc',
      emotion: 'mysterious',
      stage: 'mo_dau',
      text: 'Người hữu duyên... Ngươi cảm nhận được sát khí sau cánh cổng đá này chứ?',
      nextNodeId: 'tower_first_2',
    },
    tower_first_2: {
      id: 'tower_first_2',
      speaker: 'player',
      emotion: 'neutral',
      stage: 'gap_go',
      text: 'Tiền bối là ai? Cánh cổng này dẫn tới đâu vậy?',
      nextNodeId: 'tower_first_3',
    },
    tower_first_3: {
      id: 'tower_first_3',
      speaker: 'npc',
      emotion: 'mysterious',
      stage: 'phat_hien',
      text: 'Đây là Doanh Trại Thí Luyện — 4 tầng cửa ải chỉ mở MỖI NGÀY MỘT LẦN cho những võ giả dám vượt giới hạn.',
      nextNodeId: 'tower_menu',
    },
    tower_return: {
      id: 'tower_return',
      speaker: 'npc',
      emotion: 'mysterious',
      stage: 'gap_go',
      text:
        ctx.player.level < 10 && !ctx.player.isAdmin
          ? `${ctx.player.name}... Tu vi Cấp ${ctx.player.level} của ngươi vẫn còn mỏng. Hãy rủ thêm đồng đội nếu muốn bước vào Doanh Trại.`
          : `${ctx.player.name} đã trở lại. Bốn vị thủ lĩnh Doanh Trại vẫn đang chờ kẻ xứng tầm.`,
      nextNodeId: 'tower_menu',
    },
    tower_menu: {
      id: 'tower_menu',
      speaker: 'npc',
      emotion: 'mysterious',
      stage: 'nhiem_vu',
      text: 'Ngươi có thể lập tổ đội tối đa 4 người để cùng vượt 4 tầng. Quyết định thế nào?',
      choices: [
        {
          id: 'c_open_tower',
          label: 'Mở cổng Doanh Trại Thí Luyện & Bảng Xếp Hạng.',
          badge: '4 Tầng',
          style: 'quest',
          nextNodeId: null,
          events: [{ type: 'open_tower_modal' }],
        },
        {
          id: 'c_tower_lore',
          label: 'Trong 4 tầng Doanh Trại có những Boss nào trấn giữ?',
          style: 'accent',
          nextNodeId: 'tower_lore_1',
        },
        {
          id: 'c_tower_bye',
          label: 'Để ta rèn thêm công lực rồi quay lại.',
          style: 'secondary',
          nextNodeId: null,
        },
      ],
    },
    tower_lore_1: {
      id: 'tower_lore_1',
      speaker: 'npc',
      emotion: 'serious',
      stage: 'phat_hien',
      text: 'Ải 1: Thiết Khôi Đại Tướng. Ải 2: Thanh Phong Kiếm Sư. Ải 3: Ảnh Sát Ma Đao. Và trên đỉnh Ải 4 là Chiến Thần Thiết Ma!',
      nextNodeId: 'tower_lore_2',
    },
    tower_lore_2: {
      id: 'tower_lore_2',
      speaker: 'npc',
      emotion: 'mysterious',
      stage: 'phat_hien',
      text: 'Phá sạch quái canh cổng mới mở được đường sang tầng kế tiếp. Kẻ yếu sẽ không toàn mạng trở ra...',
      nextNodeId: 'tower_menu',
    },
  }),
};

export const DIALOGUE_TREES: Record<NpcId, DialogueTree> = {
  quest: elderTree,
  shop: shopTree,
  master: masterTree,
  tower: towerTree,
};
