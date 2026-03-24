import { CheckCircle2, ShoppingBag } from "lucide-react";
import { Button } from "../../../../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../ui/card";

interface EmailVerifiedPageProps {
  onContinue: () => void;
}

export function EmailVerifiedPage({ onContinue }: EmailVerifiedPageProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="bg-green-100 dark:bg-green-900 rounded-full p-4">
              <CheckCircle2 className="size-16 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <CardTitle>Email Verified!</CardTitle>
          <CardDescription>
            Your email has been successfully verified. You can now start shopping!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={onContinue} className="w-full">
            <ShoppingBag className="size-4 mr-2" />
            Start Shopping
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
