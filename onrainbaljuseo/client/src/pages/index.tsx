// Header와 Footer는 App.tsx에서 전역으로 관리
import OrderForm from "@/components/order/OrderForm";

export default function Home() {
  return (
    <div>
      <main className="container mx-auto px-4 py-6">
        <OrderForm />
      </main>
    </div>
  );
}
