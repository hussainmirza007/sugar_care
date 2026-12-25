-- DUMMY DATA ONLY. Run on a test database, never on the live one.
INSERT INTO access_codes (code,person_name,zone,mill)
VALUES ('100001','Test User','Test Zone','Test Mill');

INSERT INTO reports (submission_id,code_id,report_date,mill_name,bilty_no,vehicle_no,bags,original_text)
SELECT gen_random_uuid(), c.id, v.d::date, 'Test Mill', v.b, 'ABC-123', v.n, 'dummy'
FROM access_codes c, (VALUES ('2025-12-01','1',100),('2026-01-05','2',50)) v(d,b,n)
WHERE c.code='100001';

INSERT INTO parties (report_id,role,name,cnic,mobile)
SELECT id,'fake','Dummy Fake','1111111111111','03000000001' FROM reports WHERE bilty_no='1';
INSERT INTO parties (report_id,role,name,cnic,mobile,city)
SELECT id,'real','Dummy Real','2222222222222','03000000002','Test City' FROM reports;
-- same "fake" CNIC appears again, now as real buyer on another report
UPDATE parties SET cnic='1111111111111'
WHERE role='real' AND report_id=(SELECT id FROM reports WHERE bilty_no='2');

SELECT report_date, person_key, bags, till_date_total FROM purchases ORDER BY report_date;
SELECT * FROM alerts;
