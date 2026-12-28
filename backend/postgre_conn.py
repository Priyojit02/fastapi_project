import os


from dotenv import load_dotenv

from sqlalchemy import create_engine, text, String, Integer, Float, Column, engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from data import student_id

#step-->1 we need database url
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

#step-->2 Engine = the road to the database

engine = create_engine(DATABASE_URL)
#
# with engine.connect() as conn:
#     version = conn.execute(text("SELECT version()")).scalar()
#     print(f"Connected to {version.split(",")[0]} of PgSQL")

class Base(DeclarativeBase):
    pass

class StudentDB(Base):
    __tablename__ = "student_records"
    student_id = Column(String,primary_key=True)
    id = Column(Integer, nullable = False)
    name = Column(String(50),nullable = False)
    age = Column(Integer, nullable = False)
    department = Column(String(100),nullable=False)
    gpa = Column(Float, nullable = False)
    enrolled= Column(Integer, nullable=False)
    email =Column(String, unique= True, nullable= False)


Base.metadata.create_all(bind=engine)
print("Table Ready ...")

SessionLocal = sessionmaker(bind=engine)

db = SessionLocal()

if db.get(StudentDB,"S001") is None:
    db.add(StudentDB(student_id="S001",
                     id= 1,
                     name="Priyojit",
                     age =24,
                     department="AgenticAI",
                     gpa=3.85,
                     enrolled=1,
                     email="Priyojit24@gmail.com"

                     ))
    db.commit()

for i in db.query(StudentDB).all():
    print(i.student_id, i.name,i.age,i.gpa)

priyojit = db.get(StudentDB,"S001")

priyojit.gpa = 4
db.commit()




