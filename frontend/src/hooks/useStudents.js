import {
  useCallback,
  useDeferredValue,
  useEffect,
  useOptimistic,
  useReducer,
  useRef,
  useTransition,
} from 'react'
import { deleteStudent, fetchStudents } from '../api.js'

const initialState = {
  students: [],
  totalStudents: 0,
  loading: true,
  slowLoad: false,
  error: '',
  apiStatus: 'checking',
  departmentInput: '',
  sortBy: '',
  order: 'desc',
  page: 1,
  limit: 5,
}

// Centralized state transitions via useReducer
function studentsReducer(state, action) {
  switch (action.type) {
    case 'FETCH_START':
      return { ...state, loading: true, error: '', slowLoad: false }
    case 'FETCH_SLOW':
      return { ...state, slowLoad: true }
    case 'FETCH_SUCCESS':
      return {
        ...state,
        loading: false,
        slowLoad: false,
        error: '',
        apiStatus: 'online',
        students: action.payload.students || [],
        totalStudents: action.payload.total_students ?? 0,
      }
    case 'FETCH_ERROR':
      return {
        ...state,
        loading: false,
        slowLoad: false,
        apiStatus: 'error',
        error: action.payload,
      }
    case 'SET_DEPARTMENT':
      return { ...state, departmentInput: action.payload, page: 1 }
    case 'SET_SORT_BY':
      return { ...state, sortBy: action.payload, page: 1 }
    case 'SET_ORDER':
      return { ...state, order: action.payload, page: 1 }
    case 'SET_LIMIT':
      return { ...state, limit: action.payload, page: 1 }
    case 'SET_PAGE':
      return { ...state, page: action.payload }
    case 'RESET_FILTERS':
      return { ...state, departmentInput: '', sortBy: '', order: 'desc', page: 1 }
    default:
      return state
  }
}

export function useStudents() {
  const [state, dispatch] = useReducer(studentsReducer, initialState)

  // useDeferredValue keeps typing responsive while the query settles
  const deferredDepartment = useDeferredValue(state.departmentInput)
  const isStaleFilter = deferredDepartment !== state.departmentInput

  // useTransition marks filter/sort/page changes as low-priority UI updates
  const [isPending, startTransition] = useTransition()

  // useRef stores mutable values across renders without triggering re-renders:
  // 1) active AbortController to cancel outdated fetch requests
  // 2) slow-load timer ID for Render cold-start feedback
  const abortRef = useRef(null)
  const slowTimerRef = useRef(null)

  // React 19 useOptimistic: removes a deleted row INSTANTLY before the API responds
  const [optimisticStudents, removeOptimistic] = useOptimistic(
    state.students,
    (currentList, deletedId) => currentList.filter((s) => s.student_id !== deletedId),
  )

  const loadStudents = useCallback(async () => {
    // Cancel any previous in-flight request so stale responses never win
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    clearTimeout(slowTimerRef.current)
    dispatch({ type: 'FETCH_START' })
    slowTimerRef.current = setTimeout(() => {
      dispatch({ type: 'FETCH_SLOW' })
    }, 3000)

    try {
      const data = await fetchStudents(
        {
          department: deferredDepartment,
          sortBy: state.sortBy,
          order: state.order,
          page: state.page,
          limit: state.limit,
        },
        controller.signal,
      )
      if (!controller.signal.aborted) {
        dispatch({ type: 'FETCH_SUCCESS', payload: data })
      }
    } catch (err) {
      if (err.name === 'AbortError') return
      dispatch({ type: 'FETCH_ERROR', payload: err.message || 'Could not reach the API' })
    } finally {
      clearTimeout(slowTimerRef.current)
    }
  }, [deferredDepartment, state.sortBy, state.order, state.page, state.limit])

  useEffect(() => {
    loadStudents()
    return () => {
      abortRef.current?.abort()
      clearTimeout(slowTimerRef.current)
    }
  }, [loadStudents])

  const removeStudent = useCallback(
    async (studentId) => {
      // Optimistically hide the row immediately; if API fails, React rolls back automatically
      return new Promise((resolve, reject) => {
        startTransition(async () => {
          removeOptimistic(studentId)
          try {
            await deleteStudent(studentId)
            if (state.students.length === 1 && state.page > 1) {
              dispatch({ type: 'SET_PAGE', payload: state.page - 1 })
            } else {
              await loadStudents()
            }
            resolve()
          } catch (err) {
            reject(err)
          }
        })
      })
    },
    [loadStudents, removeOptimistic, state.page, state.students.length],
  )

  return {
    ...state,
    students: optimisticStudents,
    deferredDepartment,
    isStaleFilter,
    isPending,
    dispatch,
    startTransition,
    loadStudents,
    removeStudent,
  }
}
