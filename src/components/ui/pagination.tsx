import { Pagination as AntPagination } from "antd";
import { useState } from "react";

interface PaginationProps {
  current: number;
  pageSize: number;
  total: number;
  onChange: (page: number, pageSize: number) => void;
  showSizeChanger?: boolean;
  showTotal?: boolean;
  pageSizeOptions?: number[];
  className?: string;
}

export function Pagination({
  current,
  pageSize,
  total,
  onChange,
  showSizeChanger = true,
  showTotal = true,
  pageSizeOptions = [10, 20, 50, 100],
  className = "",
}: PaginationProps) {
  const handleChange = (page: number, size: number) => {
    onChange(page, size);
  };

  const handleShowSizeChange = (_current: number, size: number) => {
    // Reset to page 1 when page size changes
    onChange(1, size);
  };

  return (
    <div className={`flex items-center justify-between py-4 ${className}`}>
      <AntPagination
        current={current}
        pageSize={pageSize}
        total={total}
        onChange={handleChange}
        onShowSizeChange={handleShowSizeChange}
        showSizeChanger={showSizeChanger}
        showTotal={showTotal ? (total, range) => `${range[0]}-${range[1]} of ${total} items` : undefined}
        pageSizeOptions={pageSizeOptions}
        showQuickJumper={total > 100}
      />
    </div>
  );
}

// Helper hook for pagination state management
export function usePagination(initialPageSize = 10) {
  const [current, setCurrent] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  const onChange = (page: number, size: number) => {
    setCurrent(page);
    setPageSize(size);
  };

  const reset = () => {
    setCurrent(1);
  };

  return {
    current,
    pageSize,
    onChange,
    reset,
  };
}

// Helper function to paginate data
export function paginateData<T>(data: T[], current: number, pageSize: number): T[] {
  const startIndex = (current - 1) * pageSize;
  return data.slice(startIndex, startIndex + pageSize);
}
