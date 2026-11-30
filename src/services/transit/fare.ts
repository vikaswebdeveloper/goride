// Pure train / flight fare calculation (integer paise, no I/O).
import { fromPaise, toPaise } from "@/utils/money";
import type { FareLine } from "@/services/pricing.engine";
import type { JourneyType } from "@/services/pricing.engine";
import type { TransitMode } from "./types";

export type TransitFareInput = {
  mode: TransitMode;
  journeyType: JourneyType;
  perPersonFare: number;
  passengers: number;
  convenienceFee: number;
  gstRatePercent: number;
  coupon?: { code: string; percentOff: number; maxDiscount: number | string } | null;
};

export type TransitFare = {
  mode: TransitMode;
  journeyType: JourneyType;
  passengers: number;
  legs: number;
  perPersonFare: number;
  fareAmount: number;
  convenienceFee: number;
  subtotal: number;
  discount: number;
  couponCode: string | null;
  taxableAmount: number;
  gstRatePercent: number;
  taxes: number;
  totalAmount: number;
  lines: FareLine[];
  currency: "INR";
};

export function calculateTransitFare(i: TransitFareInput): TransitFare {
  if (!Number.isInteger(i.passengers) || i.passengers < 1) throw new Error("passengers must be a positive integer");
  const legs = i.journeyType === "ROUND_TRIP" ? 2 : 1;
  const fareP = toPaise(i.perPersonFare) * i.passengers * legs;
  const feeP = toPaise(i.convenienceFee);
  const subtotalP = fareP + feeP;

  let discountP = 0;
  if (i.coupon) discountP = Math.min(Math.round((fareP * i.coupon.percentOff) / 100), toPaise(i.coupon.maxDiscount)); // discount applies to the fare, not the fee
  const taxableP = subtotalP - discountP;
  const gstP = Math.round((taxableP * i.gstRatePercent) / 100);
  const totalP = taxableP + gstP;

  const noun = i.mode === "FLIGHT" ? "Airfare" : "Train fare";
  const lines: FareLine[] = [
    {
      key: "fare",
      label: `${noun} (${i.passengers} × ₹${i.perPersonFare}${legs === 2 ? " × 2 journeys" : ""})`,
      amount: fromPaise(fareP),
    },
    { key: "fee", label: "Convenience fee", amount: fromPaise(feeP) },
  ];
  if (discountP) lines.push({ key: "discount", label: `Discount (${i.coupon!.code})`, amount: -fromPaise(discountP) });
  lines.push({ key: "gst", label: `GST @ ${i.gstRatePercent}%`, amount: fromPaise(gstP) });

  return {
    mode: i.mode, journeyType: i.journeyType, passengers: i.passengers, legs,
    perPersonFare: i.perPersonFare,
    fareAmount: fromPaise(fareP), convenienceFee: fromPaise(feeP),
    subtotal: fromPaise(subtotalP), discount: fromPaise(discountP),
    couponCode: i.coupon && discountP ? i.coupon.code : null,
    taxableAmount: fromPaise(taxableP), gstRatePercent: i.gstRatePercent,
    taxes: fromPaise(gstP), totalAmount: fromPaise(totalP), lines, currency: "INR",
  };
}
