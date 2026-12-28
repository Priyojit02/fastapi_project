from fastapi import FastAPI, HTTPException, Path, Query
import json
from pydantic import BaseModel, Field, EmailStr, ValidationError, field_validator, computed_field



app = FastAPI()

@app.get('/')
def greet():
    return {"hello"}

def load_data():
    with open("students.json","r") as file:
        return json.load(file)

def save_data(data):
    with open("students.json","w") as file:
        json.dump(data,file,indent=4)

@app.get('/student')
def student():
    return load_data()

@app.get("/student/{student_id}")
def get_id(
        student_id:str=Path(...,description="The id of the Student",
                            examples=["S001"])
):
    data = load_data()
    if student_id not in data:
        raise HTTPException(status_code=404,
                            detail=f"Student not found with id {student_id}")
    return data[student_id]

@app.get('/filter')
def filter_student(department:str=Query(None, description="Show only students of the course",
                                        examples=["Electronics"])):
    data=load_data()


    if department is None:
        return data

    filtered={}
    for student_id , info in data.items():
        if info["department"].strip().lower()==department.strip().lower():
            filtered[student_id]=info


    return filtered

SORT_FIELDS=["gpa","age","name"]
SORT_ORDER=["asc","desc"]
@app.get('/sort')
def sort_students(
        sort_by: str=Query(None, description="Sort by marks, name , age",
                           examples=["gpa"]),
        order:str=Query("asc", description="Sort by order",
                        examples=["asc","desc"]),

):
    if sort_by not in SORT_FIELDS:
        raise HTTPException(
            status_code=404,
            detail =f"Invalid sort by {sort_by}, Choose from {SORT_FIELDS}"
        )

    if order not in SORT_ORDER:
        raise HTTPException(
            status_code=404,
            detail=f"Invalid order {order}. Choose from {SORT_ORDER}"
        )

    data = load_data()

    #step1 --> Turn dict into a list putting id inside each student
    student=[]
    for student_id , info in data.items():
        info["id"]= student_id
        student.append(info)

    #step2->sort the list by chosen field
    reverse = (order=="desc")

    sorted_students = sorted(student,key=lambda s: s[sort_by], reverse=reverse)

    return sorted_students

@app.get("/paginate")
def paginate_student(
        page:int =Query(1,ge=1,description="Which page you want (start from 1)")
                     ,
        limit:int=Query(2, ge=1, le=100, description="How many Students on one page")
):
    data =load_data()
    student=[]
    for student_id, info in data.items():
        info["id"]= student_id
        student.append(info)

    start = (page-1)*limit
    end = start+limit

    page_student = student[start : end]

    total_students =len(student)

    return{
        "page":page,
        "limit":limit,
        "total_students":total_students,
        "students":page_student
    }
"""
POST--> data comes in the Body (a json object sent with request)
and validated automatically , Bad data -->422
"""
class Student(BaseModel):
    student_id:str =Field(...,examples=["S001"])
    id:int =Field(...,examples=[1])
    name:str =Field(...,min_length=2, max_length=50)
    age:int =Field(...,gt=0,le=100)
    gpa:float=Field(...,ge=0,le=4)
    department:str=Field(...,max_length=50)
    enrolled:int
    email:EmailStr=Field(...,max_length=100)

    @field_validator("name")
    @classmethod
    def check_name(cls,value):
        if not value.replace(" ","").isalpha():
            raise ValueError("Name must Contain only letters and spaces")

        return value.title()

    @computed_field
    @property
    def grade(self)->str:
        if self.gpa >=3.8:
            return "A+"
        elif self.gpa>=3.5:
            return "A"
        elif self.gpa>=3:
            return "B"
        else:
            return "F"



    @field_validator("department")
    @classmethod
    def clean_department(cls,value:str)->str:
        return value.strip().lower()

@app.post('/create',status_code=201)
def create_student(student:Student):
    data =load_data()

    data[student.student_id]=student.model_dump(exclude={"student_id","grade"})
    save_data(data)

    return {"message":"Student created Successfully",
            "student":student}


class StudentUpdate(BaseModel):
    id: int | None = Field(None, ge=1, le=1000)
    name: str | None = Field(None, min_length=2, max_length=50)
    age: int | None = Field(None, gt=0, le=100)
    department: str | None = Field(None, max_length=50)
    gpa: float | None = Field(None, ge=0, le=4)
    enrolled: int | None = None
    email: EmailStr | None = None



@app.put('/update/{student_id}')
def update_student(
        student_update: StudentUpdate,
        student_id: str = Path(..., description="The id of the Student",
                               examples=["S001"])

):
    data = load_data()

    if student_id not in data:
        raise HTTPException(
            status_code=404,
            detail=f"Student with id '{student_id}' not found"
        )

    existing = data[student_id]
    update = student_update.model_dump(exclude_unset=True)
    for key, value in update.items():
        existing[key] = value

    try:
        student = Student(student_id=student_id, **existing)
    except ValidationError as e:
        raise HTTPException(status_code=422, detail=e.errors())

    data[student_id] = student.model_dump(exclude={"student_id", "grade"})

    save_data(data)

    return {"message": "Student updated successfully", "student": student}



@app.delete('/delete/{student_id}')
def delete_student(
        student_id : str =Path(..., description="The id of Student",
                               examples=["S001"]),

):
    data =load_data()
    if student_id not in data:
        raise HTTPException(
            status_code=404,
            detail=f"Student with id '{student_id}' not found"
        )

    del data[student_id]
    save_data(data)

    return {"message":f"Studnet '{student_id}'deleted successfully"}