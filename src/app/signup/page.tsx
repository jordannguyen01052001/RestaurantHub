import { SignUpForm } from '@/components/auth/signup-form';
import { LanguageToggle } from '@/components/common/language-toggle';

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-gutter-mobile">
      <div className="w-full max-w-md mx-auto">
        <div className="flex justify-end mb-4">
          <LanguageToggle />
        </div>
        <h1 className="font-headline-lg text-headline-lg text-primary text-center mb-8">RestaurantHub</h1>
        <SignUpForm />
      </div>
    </div>
  );
}
