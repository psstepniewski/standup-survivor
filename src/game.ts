import { drawFloor } from './floor';
import { Player } from './player';

export class Game {
  player = new Player();
  camX = 0;
  camY = 0;
  width = 0;
  height = 0;

  resize(w: number, h: number) {
    this.width = w;
    this.height = h;
  }

  update(dt: number) {
    this.player.update(dt);
    this.camX = this.player.x - this.width / 2;
    this.camY = this.player.y - this.height / 2;
  }

  draw(ctx: CanvasRenderingContext2D) {
    drawFloor(ctx, this.camX, this.camY, this.width, this.height);
    this.player.draw(ctx, this.camX, this.camY);
  }
}
