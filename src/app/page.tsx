export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-on-background">
      <main className="flex flex-col items-center gap-stack-default px-gutter-mobile text-center">
        <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-main">
          RestaurantHub
        </h1>
        <p className="text-body-md text-text-muted">
          Multi-tenant restaurant management platform.
        </p>
      </main>
    </div>
  );
}
