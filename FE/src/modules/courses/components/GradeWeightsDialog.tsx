import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { SlidersHorizontal, Loader2, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/shared/components/ui/dialog';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { coursesApi } from '../api/courses.api';
import { DEFAULT_GRADE_WEIGHTS, type GradeWeights } from '../types/assignment.types';

interface GradeWeightsDialogProps {
  classId: string;
  currentWeights?: GradeWeights;
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

const WEIGHT_FIELDS: Array<{
  key: keyof GradeWeights;
  label: string;
  description: string;
  accentClass: string;
}> = [
  {
    key: 'REGULAR',
    label: 'Thường xuyên / Bài tập lab',
    description: 'Mặc định 20% — Đánh giá quá trình học và bài tập hàng tuần',
    accentClass: 'border-primary/40 focus-visible:ring-primary'
  },
  {
    key: 'MIDTERM',
    label: 'Kiểm tra Giữa kỳ',
    description: 'Mặc định 30% — Đánh giá kiến thức nửa đầu học kỳ',
    accentClass: 'border-amber-500/40 focus-visible:ring-amber-500'
  },
  {
    key: 'FINAL',
    label: 'Cuối khóa / Đồ án tốt nghiệp',
    description: 'Mặc định 50% — Bài thi hoặc dự án tổng kết cuối môn',
    accentClass: 'border-purple-500/40 focus-visible:ring-purple-500'
  },
  {
    key: 'OTHER',
    label: 'Thực hành / Khác',
    description: 'Mặc định 0% — Điểm thưởng hoặc chuyên đề bổ sung',
    accentClass: 'border-blue-500/40 focus-visible:ring-blue-500'
  }
];

export const GradeWeightsDialog = ({
  classId,
  currentWeights,
  trigger,
  onSuccess
}: GradeWeightsDialogProps) => {
  const [open, setOpen] = useState(false);
  const [weights, setWeights] = useState<GradeWeights>(currentWeights || DEFAULT_GRADE_WEIGHTS);
  const queryClient = useQueryClient();

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setWeights(currentWeights || DEFAULT_GRADE_WEIGHTS);
    }
    setOpen(nextOpen);
  };

  const totalPercent =
    Number(weights.REGULAR || 0) +
    Number(weights.MIDTERM || 0) +
    Number(weights.FINAL || 0) +
    Number(weights.OTHER || 0);

  const isTotalValid = Math.abs(totalPercent - 100) < 0.01;

  const mutation = useMutation({
    mutationFn: (payload: GradeWeights) => coursesApi.updateClassGradeWeights(classId, payload),
    onSuccess: () => {
      toast.success('Đã cập nhật cấu trúc trọng số điểm cho lớp học!');
      queryClient.invalidateQueries({ queryKey: ['class-gradebook', classId] });
      queryClient.invalidateQueries({ queryKey: ['class-detail', classId] });
      queryClient.invalidateQueries({ queryKey: ['class-assignments', classId] });
      setOpen(false);
      onSuccess?.();
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { message?: string } } };
      const msg =
        apiErr?.response?.data?.message || 'Không thể lưu cấu hình trọng số điểm.';
      toast.error(msg);
    }
  });

  const handleFieldChange = (key: keyof GradeWeights, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, Math.min(100, Number(rawValue)));
    setWeights((prev) => ({
      ...prev,
      [key]: Number.isFinite(parsed) ? parsed : 0
    }));
  };

  const applyPreset = (preset: GradeWeights) => {
    setWeights(preset);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTotalValid) {
      toast.error('Tổng trọng số của tất cả các nhóm phải bằng đúng 100%');
      return;
    }
    mutation.mutate(weights);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            size="sm"
            variant="outline"
            className="text-xs gap-1.5 border-border hover:bg-muted font-semibold"
          >
            <SlidersHorizontal className="size-3.5 text-primary" />
            Cấu hình trọng số
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground text-base">
            <SlidersHorizontal className="size-4 text-primary" />
            Cấu hình Trọng số Điểm (E4-S4)
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Thiết lập tỷ lệ phần trăm cho từng loại bài tập để hệ thống tự động tính GPA tổng kết theo trọng số. Tổng tỷ lệ phải bằng 100%.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4 pt-1">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-muted-foreground">Mẫu nhanh:</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset({ REGULAR: 20, MIDTERM: 30, FINAL: 50, OTHER: 0 })}
              className="h-7 px-2.5 text-[11px] gap-1"
            >
              <RotateCcw className="size-3" />
              Chuẩn (20 / 30 / 50)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset({ REGULAR: 30, MIDTERM: 30, FINAL: 40, OTHER: 0 })}
              className="h-7 px-2.5 text-[11px]"
            >
              30 / 30 / 40
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset({ REGULAR: 20, MIDTERM: 20, FINAL: 40, OTHER: 20 })}
              className="h-7 px-2.5 text-[11px]"
            >
              Có thực hành (20 / 20 / 40 / 20)
            </Button>
          </div>

          {/* 4 Category Inputs */}
          <div className="space-y-3">
            {WEIGHT_FIELDS.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border"
              >
                <div className="space-y-0.5 min-w-0">
                  <Label htmlFor={`weight-${field.key}`} className="text-xs font-semibold text-foreground">
                    {field.label}
                  </Label>
                  <p className="text-[11px] text-muted-foreground truncate">{field.description}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Input
                    id={`weight-${field.key}`}
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={weights[field.key]}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    className={`w-20 h-9 text-right font-mono text-sm font-bold ${field.accentClass}`}
                  />
                  <span className="text-xs font-bold text-muted-foreground">%</span>
                </div>
              </div>
            ))}
          </div>

          {/* Total Progress & Status */}
          <div
            className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
              isTotalValid
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-destructive/10 border-destructive/30 text-destructive'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {isTotalValid ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <AlertTriangle className="size-4 shrink-0" />
              )}
              <span>
                {isTotalValid
                  ? 'Tổng trọng số hợp lệ (100%)'
                  : `Tổng hiện tại là ${totalPercent}% — cần điều chỉnh đúng 100%`}
              </span>
            </div>
            <span className="font-mono font-black text-sm">{totalPercent}%</span>
          </div>

          <DialogFooter className="pt-2 border-t border-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isTotalValid || mutation.isPending}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs gap-1.5"
            >
              {mutation.isPending && <Loader2 className="size-3.5 animate-spin" />}
              Lưu cấu hình trọng số
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
