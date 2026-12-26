import { GraderMark } from "@/components/grader-mark";
import { formatGradeUsd, formatUsd } from "@/lib/format";

type PriceStackProps = {
  raw: number | null;
  psa10: number | null;
  bgsBlack: number | null;
  compact?: boolean;
};

export function PriceStack({ raw, psa10, bgsBlack, compact = false }: PriceStackProps) {
  return (
    <dl className={compact ? "price-stack compact" : "price-stack"}>
      <div>
        <dt>Raw</dt>
        <dd>{formatUsd(raw)}</dd>
      </div>
      <div>
        <dt>
          {compact ? "PSA 10" : (
            <>
              <GraderMark grader="PSA" />
              PSA 10
            </>
          )}
        </dt>
        <dd>{formatGradeUsd(psa10)}</dd>
      </div>
      <div>
        <dt>
          {compact ? "BGS BL" : (
            <>
              <GraderMark grader="BGS" />
              BGS BL
            </>
          )}
        </dt>
        <dd>{formatGradeUsd(bgsBlack)}</dd>
      </div>
    </dl>
  );
}
