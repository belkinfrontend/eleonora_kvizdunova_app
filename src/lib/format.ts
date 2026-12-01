const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  // Game dates are calendar dates, so the server time zone must not shift them.
  timeZone: "UTC",
});

export function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(isoDate));
}

export function formatMovieCount(count: number): string {
  return `${count} ${count === 1 ? "movie" : "movies"}`;
}
