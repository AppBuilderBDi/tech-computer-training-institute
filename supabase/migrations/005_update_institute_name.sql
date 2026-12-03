-- 005_update_institute_name.sql
-- Updates existing institute_settings records to the official institute name.

ALTER TABLE public.institute_settings
  ALTER COLUMN name_bn SET DEFAULT 'টেক কম্পিউটার ট্রেনিং ইনস্টিটিউট',
  ALTER COLUMN name_en SET DEFAULT 'TECH COMPUTER TRAINING INSTITUTE';

UPDATE public.institute_settings
SET
  name_bn = 'টেক কম্পিউটার ট্রেনিং ইনস্টিটিউট',
  name_en = 'TECH COMPUTER TRAINING INSTITUTE',
  email = 'info@techcomputer.edu.bd',
  website = 'https://techcomputer.edu.bd';
