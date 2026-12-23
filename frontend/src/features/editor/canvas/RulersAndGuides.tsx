import { useState } from 'react';
import type { CanvasGuide } from '../types';

interface RulersAndGuidesProps {
  canvasLeft: number;
  canvasTop: number;
  canvasWidth: number;
  canvasHeight: number;
  guidesVisible: boolean;
  guidesLocked: boolean;
  guides: CanvasGuide[];
  onCreateGuide: (orientation: 'horizontal' | 'vertical', position: number) => void;
  onMoveGuide: (id: string, position: number) => void;
  onRemoveGuide: (id: string) => void;
  onClearGuides: () => void;
  onToggleGuides: () => void;
  onToggleLockGuides: () => void;
}

export function RulersAndGuides({
  canvasLeft,
  canvasTop,
  canvasWidth,
  canvasHeight,
  guidesVisible,
  guidesLocked,
  guides,
  onCreateGuide,
  onMoveGuide,
  onRemoveGuide,
  onClearGuides,
  onToggleGuides,
  onToggleLockGuides,
}: RulersAndGuidesProps) {
  const [draggingGuideId, setDraggingGuideId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; guideId?: string } | null>(null);

  if (!guidesVisible) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[46] select-none">
      {guides.map((guide) =>
        guide.orientation === 'vertical' ? (
          <div
            key={guide.id}
            className="pointer-events-auto absolute top-0 h-full"
            style={{
              left: canvasLeft + guide.position - 5,
              width: 11,
              cursor: guidesLocked ? 'default' : 'ew-resize',
            }}
            onMouseDown={(e) => {
              if (guidesLocked) return;
              e.preventDefault();
              e.stopPropagation();
              setDraggingGuideId(guide.id);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, guideId: guide.id });
            }}
          >
            <div className="mx-auto h-full w-px bg-violet-500" />
          </div>
        ) : (
          <div
            key={guide.id}
            className="pointer-events-auto absolute left-0 w-full"
            style={{
              top: canvasTop + guide.position - 5,
              height: 11,
              cursor: guidesLocked ? 'default' : 'ns-resize',
            }}
            onMouseDown={(e) => {
              if (guidesLocked) return;
              e.preventDefault();
              e.stopPropagation();
              setDraggingGuideId(guide.id);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ x: e.clientX, y: e.clientY, guideId: guide.id });
            }}
          >
            <div className="my-auto h-px w-full bg-violet-500" />
          </div>
        ),
      )}

      {draggingGuideId && (
        <div
          className="pointer-events-auto fixed inset-0"
          onMouseMove={(e) => {
            const g = guides.find((x) => x.id === draggingGuideId);
            if (!g) return;
            const next = g.orientation === 'vertical' ? e.clientX - canvasLeft : e.clientY - canvasTop;
            onMoveGuide(draggingGuideId, next);
          }}
          onMouseUp={(e) => {
            const g = guides.find((x) => x.id === draggingGuideId);
            if (g) {
              const out =
                g.orientation === 'vertical'
                  ? e.clientX < canvasLeft - 80 || e.clientX > canvasLeft + canvasWidth + 80
                  : e.clientY < canvasTop - 80 || e.clientY > canvasTop + canvasHeight + 80;
              if (out) onRemoveGuide(g.id);
            }
            setDraggingGuideId(null);
          }}
        />
      )}

      {menu && (
        <div
          className="pointer-events-auto fixed z-[60] min-w-[180px] rounded-md border border-slate-700 bg-slate-900 p-1 text-xs text-white shadow-xl"
          style={{ left: menu.x, top: menu.y }}
        >
          {menu.guideId ? (
            <>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  if (menu.guideId) onRemoveGuide(menu.guideId);
                  setMenu(null);
                }}
              >
                Delete Guide
              </button>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onToggleLockGuides();
                  setMenu(null);
                }}
              >
                {guidesLocked ? 'Unlock Guides' : 'Lock Guides'}
              </button>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onToggleGuides();
                  setMenu(null);
                }}
              >
                {guidesVisible ? 'Hide Guides' : 'Show Guides'}
              </button>
            </>
          ) : (
            <>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onCreateGuide('horizontal', canvasHeight / 2);
                  setMenu(null);
                }}
              >
                Add Horizontal Guide
              </button>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onCreateGuide('vertical', canvasWidth / 2);
                  setMenu(null);
                }}
              >
                Add Vertical Guide
              </button>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onClearGuides();
                  setMenu(null);
                }}
              >
                Clear Guides
              </button>
              <button
                className="block w-full rounded px-2 py-1 text-left hover:bg-slate-800"
                onClick={() => {
                  onToggleLockGuides();
                  setMenu(null);
                }}
              >
                {guidesLocked ? 'Unlock Guides' : 'Lock Guides'}
              </button>
            </>
          )}
          <button
            className="mt-1 block w-full rounded px-2 py-1 text-left text-slate-300 hover:bg-slate-800"
            onClick={() => setMenu(null)}
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
