import { colors } from "@/lib/colors";

const COLS = 24;
const ROWS = 16;
const CELL = 20;
const HEADER = 40;

type Cell = { x: number; y: number };

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

/** A self-playing snake game, drawn to a canvas that becomes the console's screen. */
export function createSnake() {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL + HEADER;
  const ctx = canvas.getContext("2d")!;

  let snake: Cell[] = [];
  let food: Cell = { x: 17, y: 5 };
  let score = 0;

  const reset = () => {
    snake = Array.from({ length: 7 }, (_, i) => ({ x: 9 - i, y: 9 }));
    score = 0;
  };

  const isFree = (cell: Cell) =>
    cell.x >= 0 && cell.y >= 0 && cell.x < COLS && cell.y < ROWS && !snake.some((part) => same(part, cell));

  const placeFood = () => {
    do {
      food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
    } while (!isFree(food));
  };

  const draw = () => {
    ctx.fillStyle = colors.ink;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#2c2b28";
    for (let x = 0; x < COLS; x++)
      for (let y = 0; y < ROWS; y++) ctx.fillRect(x * CELL + 9, y * CELL + HEADER + 9, 2, 2);

    ctx.fillStyle = colors.bone;
    ctx.font = "600 20px ui-monospace, Menlo, monospace";
    ctx.fillText("snake.ts", 14, 27);
    ctx.textAlign = "right";
    ctx.fillText(String(score).padStart(3, "0"), canvas.width - 14, 27);
    ctx.textAlign = "left";
    ctx.fillRect(0, HEADER - 2, canvas.width, 2);

    ctx.beginPath();
    ctx.arc((food.x + 0.5) * CELL, (food.y + 0.5) * CELL + HEADER, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colors.vermilion;
    ctx.lineWidth = 16;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    snake.forEach(({ x, y }) => ctx.lineTo((x + 0.5) * CELL, (y + 0.5) * CELL + HEADER));
    ctx.stroke();
  };

  reset();
  draw();

  return {
    canvas,
    step() {
      const [head] = snake;
      const next = [
        { x: head.x + 1, y: head.y },
        { x: head.x - 1, y: head.y },
        { x: head.x, y: head.y + 1 },
        { x: head.x, y: head.y - 1 },
      ]
        .filter(isFree)
        .sort(
          (a, b) =>
            Math.abs(a.x - food.x) + Math.abs(a.y - food.y) - Math.abs(b.x - food.x) - Math.abs(b.y - food.y),
        )[0];

      if (!next) {
        reset();
        placeFood();
      } else {
        snake.unshift(next);
        if (same(next, food)) {
          score += 1;
          placeFood();
        }
        if (snake.length > 7 + Math.min(score, 22)) snake.pop();
      }
      draw();
    },
  };
}
