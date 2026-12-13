import Phaser from 'phaser';

const loadingPromises = new Map<string, Promise<void>>();

/**
 * 動態懶加載（Dynamic import）小遊戲場景：
 * 首屏開啟時無需下載與解析四個小遊戲程式碼，待玩家走近挑戰桌觸發時才即時載入並註冊場景。
 * 載入中重複觸發會等待同一 Promise，不會靜默失敗；import 後一律用 game.scene.start，
 * 唔依賴 host Explore 仍然 active。
 */
export async function launchMinigameScene(
  hostScene: Phaser.Scene,
  sceneKey: string
): Promise<void> {
  const game = hostScene.game;

  if (game.scene.getScene(sceneKey)) {
    game.scene.start(sceneKey);
    return;
  }

  const existing = loadingPromises.get(sceneKey);
  if (existing) {
    try {
      await existing;
    } catch {
      // 第一次載入失敗時下面會再試
    }
    if (game.scene.getScene(sceneKey)) {
      game.scene.start(sceneKey);
    }
    return;
  }

  const loadPromise = (async () => {
    let SceneCtor: Phaser.Types.Scenes.SceneType | null = null;
    switch (sceneKey) {
      case 'TalentMinigame': {
        const mod = await import('../minigames/TalentMinigame');
        SceneCtor = mod.TalentMinigame;
        break;
      }
      case 'WhackMinigame': {
        const mod = await import('../minigames/WhackMinigame');
        SceneCtor = mod.WhackMinigame;
        break;
      }
      case 'ArcheryMinigame': {
        const mod = await import('../minigames/ArcheryMinigame');
        SceneCtor = mod.ArcheryMinigame;
        break;
      }
      case 'SouthernTourMinigame': {
        const mod = await import('../minigames/SouthernTourMinigame');
        SceneCtor = mod.SouthernTourMinigame;
        break;
      }
      default:
        throw new Error(`未知小遊戲場景：${sceneKey}`);
    }

    if (SceneCtor && !game.scene.getScene(sceneKey)) {
      game.scene.add(sceneKey, SceneCtor, false);
    }
  })();

  loadingPromises.set(sceneKey, loadPromise);
  try {
    await loadPromise;
    if (game.scene.getScene(sceneKey)) {
      game.scene.start(sceneKey);
    }
  } finally {
    loadingPromises.delete(sceneKey);
  }
}
