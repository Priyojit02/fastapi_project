import os


from dotenv import load_dotenv
from pydantic import BaseModel, Field, EmailStr, ValidationError, field_validator, computed_field, ConfigDict

from sqlalchemy import create_engine, text, String, Integer, Float, Column, func
from sqlalchemy.orm import DeclarativeBase, sessionmaker, Session

#step-->1 we need database url
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

#step-->2 Engine = the road to the database

engine = create_engine(DATABASE_URL)

# with engine.connect() as conn:
#     version = conn.execute(text("SELECT version()")).scalar()
#     print(f"Connected to {version.split(",")[0]} of PgSQL")

SessionLocal = sessionmaker(bind=engine)

# db = SessionLocal()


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





class StudentCreate(BaseModel):
    student_id:str =Field(...,examples=["S001"])
    id:int =Field(...,examples=[1])
    name:str=Field(...,min_length=2,max_length=50)
    age:int =Field(...,gt=0,le=100)
    department:str=Field(...,min_length=2,max_length=100)
    gpa:float=Field(...,ge=0,le=4)
    enrolled:int =Field(...,ge=0,le=1)
    email:EmailStr

    @field_validator("name")
    @classmethod
    def check_name(cls,value):
        if not value.replace(" ","").isalpha():
            raise ValueError("Name must contain only letters and spaces ")

        return value.title()

    @field_validator("department")
    @classmethod
    def clean_department(cls,value:str)->str:
        return value.strip().lower()


class StudentUpdate(BaseModel):
    id: int | None = Field(None, ge=1, le=1000)
    name: str | None = Field(None, min_length=2, max_length=50)
    age: int | None = Field(None, gt=0, le=100)
    department: str | None = Field(None, max_length=50)
    gpa: float | None = Field(None, ge=0, le=4)
    enrolled: int | None = None
    email: EmailStr | None = None

    @field_validator("name")
    @classmethod
    def check_name(cls, value):
        if value is None:
            return value
        if not value.replace(" ", "").isalpha():
            raise ValueError("Name must contain only letters and spaces ")

        return value.title()



#part 6 pydantic schemas for output

class StudentResponse(StudentCreate):

    model_config = ConfigDict(from_attributes=True)



    @computed_field
    @property
    def grade(self)->str:
        if self.gpa>=3.85:
            return "A+"
        elif self.gpa>=3.8:
            return "A"
        elif self.gpa>=3.5:
            return "B"
        else:
            return "F"







#part--> 7[opens a session , gives it to the endpoint , always closes it , replaces load_data/savedata]

def get_db():
    db=SessionLocal()
    try:
        yield db

    finally:
        db.close()



from fastapi import FastAPI, Path, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app= FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

#depends(get_db) means before running the endpoint, run the get_db() function and give me what this gives

@app.get('/student/{student_id}',response_model=StudentResponse)
def get_student(
        student_id:str=Path(...,description="The id of the student",examples=["S001"]),
        db:Session=Depends(get_db)
):
    student=db.get(StudentDB, student_id)
    if student is None:
        raise HTTPException(
            status_code=404,
            detail=f"Student with the Id '{student_id}' not found"
        )

    return student


from sqlalchemy.exc import IntegrityError

@app.post('/CreateStudent',response_model=StudentResponse,status_code=201)
def create_student(
        student:StudentCreate,
        db:Session=Depends(get_db)
):
    if db.get(StudentDB,student.student_id):
        raise HTTPException(
            status_code=400,
            detail=f"Student with Id '{student.student_id}' already exist"
        )

    new_student= StudentDB(**student.model_dump())
    db.add(new_student)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Email '{student.email}' is already exist")

    db.refresh(new_student)
    return new_student

@app.put('/UpdateStudent/{student_id}', response_model=StudentResponse)
def update_student(
        student_update: StudentUpdate,
        student_id: str = Path(..., description="The id of the student"),
        db: Session = Depends(get_db),
):
    existing_student = db.get(StudentDB, student_id)
    if existing_student is None:
        raise HTTPException(
            status_code=404,
            detail=f"Student with the Id '{student_id}' not found"
        )
    changes = student_update.model_dump(exclude_unset=True)  # only fields sent

    for key, value in changes.items():
        setattr(existing_student, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Email '{existing_student.email}' is already exist")

    db.refresh(existing_student)
    return existing_student



@app.delete('/DeleteStudent/{student_id}')
def DeleteStudent(student_id:str =Path(...,description="The id of the student"),
                  db:Session = Depends(get_db)
):
    student = db.get(StudentDB,student_id)
    if student is None:
        raise HTTPException(
            status_code=404,
            detail=f"Student with id '{student_id}' not found"
        )
    db.delete(student)
    db.commit()
    return{"message":f"Student '{student_id}' deleted successfully"}

SORT_FILTERS=["gpa","age","name"]
SORT_ORDER=["asc","desc"]

@app.get('/students')
def get_all(
        department:str=Query(None, description="Show only students of the course",
                             examples=["Electronics"]),
        sort_by: str | None= Query(None,description="sort by gpa,name, marks"),
        order:str =Query("asc",description="asc or desc", examples=["asc"]),
        page:int =Query(1,ge=1,description="Which page you want (start from 1)"),
        limit:int=Query(2, ge=1, le=100, description="How many Students on one page"),
        db:Session=Depends(get_db)
):
    if sort_by is not None and sort_by not in SORT_FILTERS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort by '{sort_by}', choose from {SORT_FILTERS}"
        )

    if order not in SORT_ORDER:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort by '{order}', choose from {SORT_ORDER}"
        )

    query = db.query(StudentDB)

    if department:
        query = query.filter(func.lower(StudentDB.department)==department.strip().lower())


    if sort_by is not None:
        col = getattr(StudentDB,sort_by)

        if order =="desc":
            query =query.order_by(col.desc())
        else:
            query = query.order_by(col.asc())
    else:
        query = query.order_by(StudentDB.student_id)

    total_students = query.count()
    start = (page-1)*limit

    students= query.offset(start).limit(limit).all()

    return{
        "page":page,
        "limit":limit,
        "total_students":total_students,
        "students":students

    }












