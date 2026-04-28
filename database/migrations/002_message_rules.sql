CREATE OR REPLACE FUNCTION enforce_admin_inbox_messages()
RETURNS TRIGGER AS $$
DECLARE
  sender_role VARCHAR(20);
  receiver_role VARCHAR(20);
BEGIN
  SELECT role INTO sender_role FROM users WHERE id = NEW.sender_id;
  SELECT role INTO receiver_role FROM users WHERE id = NEW.receiver_id;

  IF sender_role IS DISTINCT FROM 'user' OR receiver_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'messages кестесіне тек user -> admin хабарламалары ғана сақталады';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS messages_admin_inbox_only ON messages;

CREATE TRIGGER messages_admin_inbox_only
BEFORE INSERT OR UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION enforce_admin_inbox_messages();
