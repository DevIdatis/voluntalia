/** La primera, la última y las de alrededor de la actual; null es un hueco entre ellas. */
export const getVisiblePages = (current: number, totalPages: number): (number | null)[] => {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (page) => page === 1 || page === totalPages || Math.abs(page - current) <= 1
  );
  return pages.flatMap((page, i) => (i > 0 && page - pages[i - 1] > 1 ? [null, page] : [page]));
};
