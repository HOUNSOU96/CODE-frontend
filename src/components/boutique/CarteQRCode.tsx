import React from "react";
import QRCode from "react-qr-code";

type CardType = "personal" | "customer" | "business";

type Props = {
  cardNumber: string;
  cardType: CardType;
  size?: number;
};

export const cardVerificationUrl = (
  cardType: CardType,
  cardNumber: string
) => {
  return `${window.location.origin}/verification-carte/${cardType}/${encodeURIComponent(cardNumber)}`;
};

const CarteQRCode: React.FC<Props> = ({
  cardNumber,
  cardType,
  size = 84,
}) => {
  if (!cardNumber) return null;

  return (
    <div className="inline-flex flex-col items-center gap-1 rounded-lg bg-white p-2 shadow-md">
      <QRCode
        value={cardVerificationUrl(cardType, cardNumber)}
        size={size}
        bgColor="#FFFFFF"
        fgColor="#000000"
        level="H"
        includeMargin
      />
      <span className="text-[8px] font-black tracking-wide text-slate-800">
        VÉRIFICATION CODE
      </span>
    </div>
  );
};

export default CarteQRCode;
