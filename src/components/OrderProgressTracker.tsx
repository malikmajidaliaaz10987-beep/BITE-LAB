import React from 'react';
import {
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  XCircle,
} from 'lucide-react';
import { OrderStatus } from '../types';

export interface OrderStageSpec {
  key: Exclude<OrderStatus, 'Cancelled'>;
  label: string;
  shortLabel: string;
  description: string;
}

export const ORDER_PROGRESS_STAGES: readonly OrderStageSpec[] = [
  {
    key: 'Pending',
    label: 'Order Placed',
    shortLabel: 'Placed',
    description: 'Order received by BITE LAB',
  },
  {
    key: 'Confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    description: 'Verified by kitchen desk',
  },
  {
    key: 'Preparing',
    label: 'Preparing',
    shortLabel: 'Preparing',
    description: 'Fresh on the grill & fryer',
  },
  {
    key: 'Out for Delivery',
    label: 'Out for Delivery',
    shortLabel: 'On Way',
    description: 'Rider heading to your door',
  },
  {
    key: 'Completed',
    label: 'Completed',
    shortLabel: 'Delivered',
    description: 'Enjoy your BITE LAB meal',
  },
] as const;

export function getOrderProgressMetrics(status: OrderStatus): {
  stageIndex: number;
  percent: number;
  isCancelled: boolean;
  isCompleted: boolean;
} {
  if (status === 'Cancelled') {
    return {
      stageIndex: -1,
      percent: 0,
      isCancelled: true,
      isCompleted: false,
    };
  }
  const idx = ORDER_PROGRESS_STAGES.findIndex((s) => s.key === status);
  const safeIdx = idx >= 0 ? idx : 0;
  const percent = Math.round(
    (safeIdx / (ORDER_PROGRESS_STAGES.length - 1)) * 100,
  );
  return {
    stageIndex: safeIdx,
    percent,
    isCancelled: false,
    isCompleted: status === 'Completed',
  };
}

function StageIcon({
  stageKey,
  done,
  active,
}: {
  stageKey: OrderStageSpec['key'];
  done: boolean;
  active: boolean;
}) {
  const iconClass = 'w-3.5 h-3.5 shrink-0';
  if (done) return <Check className={iconClass} aria-hidden="true" />;
  switch (stageKey) {
    case 'Pending':
      return <Clock className={iconClass} aria-hidden="true" />;
    case 'Confirmed':
      return <Check className={iconClass} aria-hidden="true" />;
    case 'Preparing':
      return <Flame className={iconClass} aria-hidden="true" />;
    case 'Out for Delivery':
      return <Bike className={iconClass} aria-hidden="true" />;
    case 'Completed':
      return (
        <CheckCircle2
          className={`${iconClass} ${active ? 'text-white' : ''}`}
          aria-hidden="true"
        />
      );
  }
}

export function OrderProgressTracker({
  status,
  orderNumber,
}: {
  status: OrderStatus;
  orderNumber?: string;
}) {
  const { stageIndex, percent, isCancelled, isCompleted } =
    getOrderProgressMetrics(status);

  if (isCancelled) {
    return (
      <div
        role="status"
        aria-label={
          orderNumber
            ? `Order ${orderNumber} status: Cancelled`
            : 'Order status: Cancelled'
        }
        className="pt-2"
      >
        <div className="flex items-center justify-between gap-3 text-xs mb-2">
          <div className="flex items-center gap-2 font-semibold text-[#FFF0DC]">
            <XCircle className="w-4 h-4 text-[#FF4B16] shrink-0" aria-hidden="true" />
            <span>Order Cancelled</span>
          </div>
          <span className="text-[#FFF0DC]/60">No further updates</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#B51E18]/35 overflow-hidden">
          <div className="h-full w-full bg-[#B51E18]" />
        </div>
      </div>
    );
  }

  const currentStage = ORDER_PROGRESS_STAGES[stageIndex];

  return (
    <div
      className="pt-2 space-y-3"
      aria-label={
        orderNumber
          ? `Live order progress for ${orderNumber}`
          : 'Live order progress'
      }
    >
      {/* Mobile / narrow summary + accessible progressbar */}
      <div className="flex items-center justify-between gap-3 text-xs sm:hidden">
        <span className="font-semibold text-[#FFB000]">
          Step {stageIndex + 1} of {ORDER_PROGRESS_STAGES.length} ·{' '}
          {currentStage.label}
        </span>
        <span className="text-[#FFF0DC]/65 truncate">
          {currentStage.description}
        </span>
      </div>

      {/* Track bar with aligned nodes */}
      <div className="relative">
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={`${currentStage.label}: ${currentStage.description}`}
          className="h-1.5 w-full rounded-full bg-[#393331] overflow-hidden sm:hidden"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 motion-reduce:transition-none ${
              isCompleted
                ? 'bg-emerald-500'
                : 'bg-gradient-to-r from-[#B51E18] via-[#FF4B16] to-[#FFB000]'
            }`}
            style={{ width: `${Math.max(12, percent)}%` }}
          />
        </div>

        {/* Desktop & tablet 5-stage milestone stepper */}
        <div className="hidden sm:block relative pt-1">
          {/* Connecting baseline track */}
          <div
            className="absolute top-[18px] left-[10%] right-[10%] h-1 rounded-full bg-[#393331] overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${
                isCompleted
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-[#B51E18] via-[#FF4B16] to-[#FFB000]'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>

          <ol className="relative grid grid-cols-5 gap-2">
            {ORDER_PROGRESS_STAGES.map((stage, idx) => {
              const done = idx < stageIndex || (isCompleted && idx === stageIndex);
              const active = idx === stageIndex && !isCompleted;
              const upcoming = idx > stageIndex;

              return (
                <li
                  key={stage.key}
                  aria-current={active ? 'step' : undefined}
                  className="flex flex-col items-center text-center"
                >
                  <span
                    className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center border text-xs font-semibold transition-colors duration-300 motion-reduce:transition-none ${
                      done
                        ? isCompleted
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-[#FF4B16] border-[#FF4B16] text-white'
                        : active
                          ? 'bg-[#101010] border-2 border-[#FFB000] text-[#FFB000] shadow-[0_0_12px_rgba(255,176,0,0.35)]'
                          : 'bg-[#101010] border-[#393331] text-neutral-500'
                    }`}
                  >
                    <StageIcon
                      stageKey={stage.key}
                      done={done}
                      active={active}
                    />
                  </span>

                  <span
                    className={`mt-2 text-xs font-semibold whitespace-nowrap ${
                      done
                        ? 'text-white'
                        : active
                          ? 'text-[#FFB000]'
                          : upcoming
                            ? 'text-neutral-500'
                            : 'text-white'
                    }`}
                  >
                    {stage.label}
                  </span>

                  <span className="mt-0.5 text-[11px] leading-tight text-[#FFF0DC]/55 hidden md:block max-w-[140px]">
                    {stage.description}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
