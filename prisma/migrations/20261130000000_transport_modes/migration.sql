-- CreateEnum
CREATE TYPE "TransportMode" AS ENUM ('CAR', 'TRAIN', 'FLIGHT');

-- AlterTable: train / flight bookings have no car
ALTER TABLE "Booking" ADD COLUMN "transportMode" "TransportMode" NOT NULL DEFAULT 'CAR',
ADD COLUMN "transitDetails" JSONB,
ALTER COLUMN "carId" DROP NOT NULL;
