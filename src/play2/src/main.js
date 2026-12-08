// Stack the Stable (Phaser). Portrait 1080 x 1920, scaled to fit the phone.
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: FTS.W,
  height: FTS.H,
  backgroundColor: '#070b22',
  scale: {mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH},
  input: {activePointers: 1},
  physics: {default: 'matter', matter: {gravity: {y: 1.35}, enableSleeping: true, debug: new URLSearchParams(location.search).has('debug')}},
  scene: [BootScene, HubScene, MenuScene, GameScene, PuzzleScene, MemoryScene]
});
