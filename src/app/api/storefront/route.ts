import { connection } from "next/server";
import {
  getStoreSettings,
  listPaymentMethods,
  listProducts,
} from "@/lib/db";

export async function GET() {
  await connection();
  const products = listProducts();
  const paymentMethods = listPaymentMethods(true);
  const settings = getStoreSettings();

  return Response.json({
    products,
    paymentMethods,
    settings: {
      shippingFeePhp: settings.shippingFeePhp,
      freeShippingThresholdPhp: settings.freeShippingThresholdPhp,
      googleFormUrl: settings.googleFormUrl,
      googleFormPrefillEntries: settings.googleFormPrefillEntries,
      googleFormRequiresSignin: settings.googleFormRequiresSignin,
      heroImageUrl: settings.heroImageUrl,
      campaignImage1Url: settings.campaignImage1Url,
      campaignImage2Url: settings.campaignImage2Url,
      aboutImageUrl: settings.aboutImageUrl,
    },
  });
}
