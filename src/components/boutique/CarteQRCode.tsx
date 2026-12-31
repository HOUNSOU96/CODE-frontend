import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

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
  const [image, setImage] = useState("");

  const verificationUrl = cardNumber
    ? cardVerificationUrl(cardType, cardNumber)
    : "";

  useEffect(() => {
    let cancelled = false;
    setImage("");

    if (!verificationUrl) return;

    QRCode.toDataURL(verificationUrl, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    }).then((url) => {
      if (!cancelled) setImage(url);
    }).catch((error) => {
      console.error("Erreur génération QR CODE :", error);
    });

    return () => {
      cancelled = true;
    };
  }, [verificationUrl, size]);

  if (!cardNumber) return null;

  return (
    <div
      data-card-qr
      className="inline-flex flex-col items-center gap-1 rounded-lg bg-white p-2 shadow-md"
    >
      {image ? (
        <img
          src={image}
          alt={`QR de vérification de la carte ${cardNumber}`}
          width={size}
          height={size}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            display: "block",
            objectFit: "contain",
          }}
        />
      ) : (
        <div
          style={{
            width: `${size}px`,
            height: `${size}px`,
            background: "#ffffff",
          }}
          aria-label="Génération du QR code"
        />
      )}
      <span className="text-[8px] font-black tracking-wide text-slate-800">
        VÉRIFICATION CODE
      </span>
    </div>
  );
};

export default CarteQRCode;
