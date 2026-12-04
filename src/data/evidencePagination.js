export function getPageBounds(clips, page, pageSize) {
  const totalPages = Math.ceil(clips.length / pageSize) || 1;
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const startIdx = (currentPage - 1) * pageSize;

  return { totalPages, currentPage, startIdx };
}
