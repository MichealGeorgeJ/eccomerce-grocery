import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';

interface TableWithPaginationSkeletonProps {
  columnsCount?: number;
  rowsCount?: number;
  hasCheckbox?: boolean;
  hasActions?: boolean;
  hasAvatar?: boolean;
  showHeader?: boolean;
  showPagination?: boolean;
}

export default function TableWithPaginationSkeleton({
  columnsCount = 10,
  rowsCount = 10,
  hasCheckbox = false,
  hasActions = false,
  hasAvatar = false,
  showHeader = true,
  showPagination = true,
}: TableWithPaginationSkeletonProps) {
  const effectiveColumns =
    columnsCount +
    (hasCheckbox ? 1 : 0) +
    (hasActions ? 1 : 0) +
    (hasAvatar ? 1 : 0);

  return (
    <div className="w-full space-y-6">
      {/* ==================== TABLE ==================== */}
      <div className="overflow-hidden rounded-md border border-gray-200 bg-white">
        <Table>
          {/* Header */}
          {showHeader && (
            <TableHeader>
              <TableRow>
                {hasCheckbox && (
                  <TableHead className="w-14">
                    <Skeleton className="h-5 w-5 rounded" />
                  </TableHead>
                )}
                {hasAvatar && <TableHead className="w-20" />}
                {Array.from({ length: columnsCount }).map((_, idx) => (
                  <TableHead key={idx}>
                    <Skeleton className="h-5 w-32 rounded" />
                  </TableHead>
                ))}
                {hasActions && <TableHead className="w-28 text-right" />}
              </TableRow>
            </TableHeader>
          )}

          {/* Body */}
          <TableBody>
            {Array.from({ length: rowsCount }).map((_, rowIdx) => (
              <TableRow key={rowIdx} className="animate-pulse">
                {hasCheckbox && (
                  <TableCell className="px-6 py-5">
                    <Skeleton className="h-5 w-5 rounded border border-gray-300 bg-gray-50" />
                  </TableCell>
                )}

                {hasAvatar && (
                  <TableCell className="px-6 py-5">
                    <Skeleton className="h-12 w-12 rounded-full" />
                  </TableCell>
                )}

                {Array.from({ length: columnsCount }).map((_, colIdx) => {
                  const isFirstDataCell = hasCheckbox || hasAvatar ? colIdx === 0 : true;
                  const widthClass = isFirstDataCell
                    ? 'w-40'
                    : colIdx === columnsCount - 1
                    ? 'w-32'
                    : 'w-36';

                  return (
                    <TableCell key={colIdx} className="px-6 py-5">
                      <Skeleton className={`h-5 ${widthClass} rounded`} />
                    </TableCell>
                  );
                })}

                {hasActions && (
                  <TableCell className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-2">
                      <Skeleton className="h-9 w-9 rounded" />
                      <Skeleton className="h-9 w-9 rounded" />
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ==================== PAGINATION ==================== */}
      {showPagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-1 animate-pulse">
          {/* Showing text */}
          <div className="text-sm text-muted-foreground">
            <Skeleton className="h-4 w-48 rounded" />
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Per page */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-20 rounded hidden sm:block" />
              <Skeleton className="h-9 w-16 rounded" />
            </div>

            {/* Page buttons */}
            <nav className="flex items-center gap-1">
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
              <Skeleton className="h-9 w-9 rounded" />
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}