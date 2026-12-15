
import getpass

from app.core.auth import hash_password, normalize_login
from app.db.auth import AuthRepository


def main():
    login = normalize_login(input("Логин: "))
    name = input("Имя пользователя: ").strip()

    if not name:
        raise ValueError("Имя не может быть пустым")

    password = getpass.getpass("Пароль: ")
    password_confirm = getpass.getpass("Повторите пароль: ")

    if password != password_confirm:
        raise ValueError("Пароли не совпадают")

    role = input("Роль (registrar/kb_owner): ").strip()

    if role not in ("registrar", "kb_owner"):
        raise ValueError("Недопустимая роль")

    password_hash = hash_password(password)

    user_id = AuthRepository().create_user(
        login=login,
        name=name,
        password_hash=password_hash,
        role=role,
    )

    print(f"\nПользователь успешно создан!")
    print(f"ID: {user_id}")
    print(f"Логин: {login}")
    print(f"Имя: {name}")
    print(f"Роль: {role}")


if __name__ == "__main__":
    main()
