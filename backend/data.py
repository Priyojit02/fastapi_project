data = {
    "S001": {
        "id": 1,
        "name": "Aarav Sharma",
        "age": 21,
        "department": "Computer Science",
        "gpa": 3.8,
        "enrolled": 1,
        "email":"aarav.sharma@gmail.com"
    },
    "S002": {
        "id": 2,
        "name": "Priya Patel",
        "age": 22,
        "department": "Data Science",
        "gpa": 3.9,
        "enrolled": 1,
        "email":"priya.patel@gmail.com"
    },
    "S003": {
        "id": 3,
        "name": "Rohan Verma",
        "age": 20,
        "department": "Electronics",
        "gpa": 3.5,
        "enrolled": 0,
        "email":"rohan.verma@gmail.com"
    }
}

for student_id , info in data.items():
    if info["department"] =="Data Science":
        print(info)

