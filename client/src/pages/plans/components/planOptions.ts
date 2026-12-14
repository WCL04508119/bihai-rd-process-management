import dayjs from 'dayjs';

/** 年度选项：当前年及未来一年、过去三年 */
export const buildYearOptions = (): number[] => {
  const current = dayjs().year();
  return [current + 1, current, current - 1, current - 2, current - 3];
};

/** 列表筛选的年度选项：近 5 年 */
export const buildFilterYears = (): number[] => {
  const current = dayjs().year();
  return [current, current - 1, current - 2, current - 3, current - 4];
};
