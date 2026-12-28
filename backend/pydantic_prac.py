"""
PYdantic
"""
from pydantic import BaseModel, Field, EmailStr, field_validator, computed_field
import json

# class SimpleStudent(BaseModel):
#     name:str = Field(...,min_length=2, max_length=50)
#     age:int = Field(...,gt=0,lt=100)
#     gpa:float =Field(...,gt=0,le=100)
#     department:str= "Electronics"
#     enrolled:int = 1
#
#
# # s = SimpleStudent(name="Priyojit",age=24, gpa=3.8)
#
#
#
#
# # s = SimpleStudent(name="Priyojit", age =24, gpa =3.8)
# # print(s.name,s.age,s.gpa,s.department,s.enrolled)
#
#
# class EmailStudent(BaseModel):
#     name:str
#     email:EmailStr
#
# s = EmailStudent(name="Priyojit",email="priyojit@gmail.com")
# print(s.name,s.email)


"""
Step 5 - Final Student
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

s= Student(student_id="S002",
           name="Priyo",
           id=2,
           age=24,
           department="Electronics",
           gpa=3.8,
           enrolled=1,
           email="priyo@gmail.com"

           )


# print(s.student_id,s.id,s.age,s.department,s.gpa,s.email,s.grade)
#
# for key, value in s.model_dump().items():
#     print(f"{key}:{value}")


with open("students.json","r") as file:
    raw = json.load(file)

for student_id,info in raw.items():
    s = Student(student_id=student_id,**info)
    print(s.name,s.id,s.grade)


print(raw)



