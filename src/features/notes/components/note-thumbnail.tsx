import type { NoteThumbnail as NoteThumbnailData } from "@/features/notes/types";

const WIDTH = 96;
const HEIGHT = 56;
const PAD = 4;
const GAP = 12;
const BOX_HEIGHT = 20;

function flowBoxes(count: number) {
  const width = (WIDTH - PAD * 2 - GAP * (count - 1)) / count;
  return Array.from({ length: count }, (_, index) => ({
    x: PAD + index * (width + GAP),
    y: (HEIGHT - BOX_HEIGHT) / 2,
    width,
    height: BOX_HEIGHT,
  }));
}

function sketchBoxes(count: number) {
  const columns = count === 1 ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const width = (WIDTH - PAD * 2 - GAP * (columns - 1)) / columns;
  const height = (HEIGHT - PAD * 2 - 8 * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, index) => ({
    x: PAD + (index % columns) * (width + GAP),
    y: PAD + Math.floor(index / columns) * (height + 8),
    width,
    height,
  }));
}

export function NoteThumbnail({ thumbnail }: { thumbnail: NoteThumbnailData }) {
  const isFlow = thumbnail.kind === "arrow_flow";
  const boxes = isFlow
    ? flowBoxes(thumbnail.count)
    : sketchBoxes(thumbnail.count);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      className="h-14 w-24 shrink-0 rounded-md border border-border bg-background text-inotes-secondary-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {boxes.map((box, index) => (
        <g key={index}>
          <rect {...box} rx="3" />
          {isFlow && index < boxes.length - 1 ? (
            <path
              d={`M${box.x + box.width + 2} ${HEIGHT / 2}h${GAP - 4}m-3 -2.5l3 2.5l-3 2.5`}
            />
          ) : null}
        </g>
      ))}
    </svg>
  );
}
