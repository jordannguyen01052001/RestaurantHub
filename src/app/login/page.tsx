import { LoginForm } from '@/components/auth/login-form';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full max-w-md mx-auto">
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <LoginForm />
      </div>
    </div>
  );
}
