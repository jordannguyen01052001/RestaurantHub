export function AccessDenied({ message = "You don't have access to this page." }: { message?: string }) {
  return (
    <div className="p-gutter-mobile md:p-gutter-desktop text-center py-12">
      <p className="text-error font-label-md text-label-md">{message}</p>
    </div>
  );
}
